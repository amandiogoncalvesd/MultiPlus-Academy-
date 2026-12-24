-- 021 — Mensagens entre utilizadores: a regra passa a ser a turma, e o servidor
-- passa a ser a única autoridade.
--
-- O que estava errado:
--
-- 1. `can_send_message` só conhecia o curso (`courses.teacher_id` +
--    `enrollments`), e recusava tudo o resto. Um aluno não podia escrever a um
--    colega de turma — o caso que o professor descreveu como o principal — nem à
--    administração. Um professor não podia escrever a outro professor.
-- 2. O ecrã prometia o contrário: `lib/messaging/permissions.ts` dizia aluno →
--    colegas e administração, professor → administração. Resultado: contactos
--    visíveis que falhavam ao enviar, porque quem decide é a política de INSERT.
-- 3. A lista de contactos era calculada no browser a partir de `users` e
--    `enrollments`, mas a RLS de `users` esconde quase toda a gente (um aluno vê
--    o próprio registo e os professores que o leccionam; um professor vê os seus
--    alunos) e a de `enrollments` mostra apenas as matrículas próprias. Sem ver
--    as matrículas dos outros, é impossível calcular colegas de turma no cliente.
--
-- A regra passa a viver numa função SQL, com uma RPC que devolve exactamente a
-- mesma lista que o INSERT aceita. A turma é `course_sections` +
-- `section_enrollments` e/ou o curso `courses` + `enrollments`: as duas formas
-- coexistem na academia e um aluno pode estar numa turma, num curso, ou nos dois.
--
-- | Quem       | Escreve a                                                       |
-- |------------|-----------------------------------------------------------------|
-- | ADM        | toda a gente                                                    |
-- | PROFESSOR  | alunos das suas turmas/cursos, professores e administração      |
-- | ALUNO      | colegas de turma/curso, docentes dessas turmas, administração   |
--
-- Em todos os casos, uma conversa já aberta continua aberta dos dois lados: se
-- existe qualquer mensagem entre as duas pessoas, ambas podem responder. Só a
-- primeira mensagem tem de passar a regra da turma. Sem isto, uma conversa
-- antiga (de antes de uma matrícula mudar) ficava fechada — e quem escrevia
-- primeiro não conseguia continuar a falar.

-- 1. Grupos em comum: nomes das turmas e cursos que duas pessoas partilham.
--    Devolver os nomes (e não só um booleano) serve para o ecrã explicar porque é
--    que aquela pessoa aparece na lista.
create or replace function public.messaging_shared_groups(p_a uuid, p_b uuid)
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(distinct label), '{}'::text[])
  from (
    -- Colegas na mesma turma.
    select coalesce(nullif(s.name, ''), nullif(s.code, ''), coalesce(c.title, 'Turma')) as label
      from public.section_enrollments ea
      join public.section_enrollments eb on eb.section_id = ea.section_id
      join public.course_sections s on s.id = ea.section_id
      left join public.courses c on c.id = s.course_id
     where ea.student_id = p_a
       and eb.student_id = p_b
       and ea.status in ('ACTIVE', 'COMPLETED')
       and eb.status in ('ACTIVE', 'COMPLETED')
    union
    -- Colegas no mesmo curso (matrícula ao nível do curso).
    select coalesce(nullif(c.title, ''), 'Curso')
      from public.enrollments ea
      join public.enrollments eb on eb.course_id = ea.course_id
      join public.courses c on c.id = ea.course_id
     where ea.student_id = p_a
       and eb.student_id = p_b
       and ea.status = 'ACTIVE'
       and eb.status = 'ACTIVE'
    union
    -- p_b lecciona uma turma onde p_a está inscrito.
    select coalesce(nullif(s.name, ''), nullif(s.code, ''), coalesce(c.title, 'Turma'))
      from public.course_sections s
      join public.section_enrollments se on se.section_id = s.id
      left join public.courses c on c.id = s.course_id
      left join public.section_instructors si on si.section_id = s.id
     where se.student_id = p_a
       and se.status in ('ACTIVE', 'COMPLETED')
       and (s.primary_teacher_id = p_b or si.instructor_id = p_b)
    union
    -- p_a lecciona uma turma onde p_b está inscrito.
    select coalesce(nullif(s.name, ''), nullif(s.code, ''), coalesce(c.title, 'Turma'))
      from public.course_sections s
      join public.section_enrollments se on se.section_id = s.id
      left join public.courses c on c.id = s.course_id
      left join public.section_instructors si on si.section_id = s.id
     where se.student_id = p_b
       and se.status in ('ACTIVE', 'COMPLETED')
       and (s.primary_teacher_id = p_a or si.instructor_id = p_a)
    union
    -- p_a lecciona o curso onde p_b está matriculado (modelo antigo, ao nível do curso).
    select coalesce(nullif(c.title, ''), 'Curso')
      from public.courses c
      join public.enrollments e on e.course_id = c.id and e.status = 'ACTIVE'
     where c.teacher_id = p_a
       and e.student_id = p_b
    union
    -- p_b lecciona o curso onde p_a está matriculado.
    select coalesce(nullif(c.title, ''), 'Curso')
      from public.courses c
      join public.enrollments e on e.course_id = c.id and e.status = 'ACTIVE'
     where c.teacher_id = p_b
       and e.student_id = p_a
  ) grupos;
$$;

comment on function public.messaging_shared_groups(uuid, uuid) is
  'Turmas e cursos que duas pessoas partilham. Vazio quando não partilham nada.';

-- 2. A decisão. Uma função, usada pela política de INSERT de `messages` — o
--    ecrã deixa de ter regras próprias.
create or replace function public.can_send_message(p_sender_id uuid, p_receiver_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  sender_role text := public.get_user_role(p_sender_id);
  receiver_role text := public.get_user_role(p_receiver_id);
begin
  if p_sender_id = p_receiver_id then
    return false;
  end if;

  -- Uma conversa já aberta continua aberta dos dois lados: se existe qualquer
  -- mensagem entre os dois, ambos podem responder. Só a primeira mensagem é que
  -- tem de passar a regra de turma.
  if exists (
    select 1 from public.messages m
     where (m.sender_id = p_sender_id and m.receiver_id = p_receiver_id)
        or (m.sender_id = p_receiver_id and m.receiver_id = p_sender_id)
  ) then
    return true;
  end if;

  if sender_role = 'ADMIN' then
    return true;
  end if;

  if sender_role = 'PROFESSOR' then
    return receiver_role in ('ADMIN', 'PROFESSOR')
        or (receiver_role = 'ALUNO'
            and cardinality(public.messaging_shared_groups(p_sender_id, p_receiver_id)) > 0);
  end if;

  if sender_role = 'ALUNO' then
    return receiver_role = 'ADMIN'
        or cardinality(public.messaging_shared_groups(p_sender_id, p_receiver_id)) > 0;
  end if;

  return false;
end;
$$;

comment on function public.can_send_message(uuid, uuid) is
  'Quem pode escrever a quem: ADM a todos; professor a alunos das suas turmas/cursos, professores e ADM; aluno a colegas de turma/curso, docentes e ADM.';

-- 3. A lista de contactos do chamador, com os grupos em comum. É esta lista que
--    o ecrã mostra e é esta mesma decisão que o INSERT aplica.
create or replace function public.messaging_contacts()
returns table (
  id uuid,
  email text,
  nome_completo text,
  role text,
  foto_perfil text,
  shared_groups text[]
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select auth.uid() as uid, public.get_user_role(auth.uid()) as role
  )
  select u.id, u.email, u.nome_completo, u.role, u.foto_perfil,
         public.messaging_shared_groups(me.uid, u.id) as shared_groups
    from public.users u
    cross join me
   where u.id <> me.uid
     and coalesce(u.status, 'ACTIVE') = 'ACTIVE'
     and (
       me.role = 'ADMIN'
       or (me.role = 'PROFESSOR' and (
             u.role in ('ADMIN', 'PROFESSOR')
             or (u.role = 'ALUNO'
                 and cardinality(public.messaging_shared_groups(me.uid, u.id)) > 0)))
       or (me.role = 'ALUNO' and (
             u.role = 'ADMIN'
             or cardinality(public.messaging_shared_groups(me.uid, u.id)) > 0))
     )
   order by case u.role when 'ADMIN' then 0 when 'PROFESSOR' then 1 else 2 end,
            u.nome_completo;
$$;

comment on function public.messaging_contacts() is
  'Contactos que o utilizador autenticado pode contactar, com as turmas/cursos em comum.';

-- 4. Perfis dos parceiros de conversa. A RLS de `users` esconde colegas uns dos
--    outros, e sem isto uma conversa com um colega de turma ficava sem nome na
--    lista. Devolve só os cinco campos públicos e só para quem se pode escrever
--    ou para quem já trocou mensagens connosco.
create or replace function public.messaging_profiles(p_ids uuid[] default '{}')
returns table (
  id uuid,
  email text,
  nome_completo text,
  role text,
  foto_perfil text
)
language sql
stable
security definer
set search_path = public
as $$
  select u.id, u.email, u.nome_completo, u.role, u.foto_perfil
    from public.users u
   where u.id = any(p_ids)
     and u.id <> auth.uid()
     and (
       public.can_send_message(auth.uid(), u.id)
       or exists (
         select 1 from public.messages m
          where (m.sender_id = auth.uid() and m.receiver_id = u.id)
             or (m.sender_id = u.id and m.receiver_id = auth.uid())
       )
     );
$$;

comment on function public.messaging_profiles(uuid[]) is
  'Nome, e-mail, papel e foto de parceiros de conversa, sem abrir a tabela users.';

revoke all on function public.messaging_shared_groups(uuid, uuid) from public;
revoke all on function public.messaging_contacts() from public;
revoke all on function public.messaging_profiles(uuid[]) from public;

grant execute on function public.messaging_shared_groups(uuid, uuid) to authenticated;
grant execute on function public.messaging_contacts() to authenticated;
grant execute on function public.messaging_profiles(uuid[]) to authenticated;
