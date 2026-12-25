-- 022 — O poder administrativo: cada acesso, cada página, cada aula.
--
-- O que faltava:
--
-- 1. Não existia **nenhum** registo de utilização. A administração não sabia
--    quantas vezes uma pessoa entrou, quando entrou, que páginas abriu, nem que
--    aulas viu. `audit_logs` guarda o que os administradores fizeram, não o que
--    os alunos fizeram.
-- 2. `user_presence` diz «online agora», mas só o instante: não tem história.
-- 3. Sem história, os gráficos do painel não teriam nada para desenhar sem
--    inventar números — e números inventados numa ferramenta de gestão são pior
--    do que nenhum.
--
-- O que esta migração cria:
--
--   activity_events   um append-only do que aconteceu na aplicação (entrada,
--                     página, aula aberta, aula concluída, tempo de vídeo,
--                     material, mensagem). Nunca guarda conteúdo de mensagens,
--                     palavras-passe nem teclas: só o acontecimento, o caminho,
--                     a entidade e a duração.
--   admin_users_activity(p_days)   uma linha por conta, para a tabela do
--                     diretório (sessões, páginas, dias activos, aulas, tempo).
--   admin_user_insights(id, days)  a ficha completa de uma pessoa: perfil,
--                     totais, série diária, horas, dias da semana, páginas mais
--                     visitadas, cursos, aulas (vista / concluída), presenças,
--                     notas e os últimos 60 acontecimentos.
--   admin_activity_overview(days)  a academia inteira: totais, série diária,
--                     por papel, quem mais usa, horas de ponta, cursos.
--
-- Quem lê: só ADMIN, verificado dentro da função (`admin_guard`), com
-- `security definer` para poder ler `auth.users.last_sign_in_at` (o histórico
-- real de entradas que o GoTrue guarda) sem abrir `auth` ao browser.
--
-- Quem escreve: cada pessoa escreve os **seus** acontecimentos
-- (`user_id = auth.uid()`), e apenas com a conta activa. Não há UPDATE: um
-- registo de auditoria que se pode reescrever não serve de auditoria.

-- ============================================================
-- 1. A tabela
-- ============================================================

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  session_id uuid,
  event_type text not null,
  path text,
  entity_type text,
  entity_id uuid,
  duration_seconds integer,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  constraint activity_events_type_check check (
    event_type in (
      'SESSION_START',
      'SESSION_END',
      'PAGE_VIEW',
      'LESSON_OPEN',
      'LESSON_COMPLETE',
      'VIDEO_PROGRESS',
      'MATERIAL_OPEN',
      'ASSIGNMENT_OPEN',
      'ASSESSMENT_OPEN',
      'MESSAGE_SENT',
      'DOWNLOAD',
      'ENROLLED',
      'UNENROLLED',
      'ROLE_CHANGED',
      'STATUS_CHANGED'
    )
  ),
  constraint activity_events_duration_check check (
    duration_seconds is null or (duration_seconds >= 0 and duration_seconds <= 86400)
  ),
  constraint activity_events_path_check check (path is null or length(path) <= 256),
  constraint activity_events_entity_check check (entity_type is null or length(entity_type) <= 32)
);

comment on table public.activity_events is
  'Registo append-only do que cada conta fez: entradas, páginas, aulas, tempo de vídeo. Sem conteúdo de mensagens nem credenciais.';

create index if not exists activity_events_user_time_idx
  on public.activity_events (user_id, occurred_at desc);
create index if not exists activity_events_time_idx
  on public.activity_events (occurred_at desc);
create index if not exists activity_events_type_time_idx
  on public.activity_events (event_type, occurred_at desc);
create index if not exists activity_events_entity_idx
  on public.activity_events (entity_type, entity_id)
  where entity_id is not null;

-- Uma entrada por sessão do browser: repetir a inserção (duas abas, recarga
-- logo a seguir à entrada) não conta como duas entradas.
create unique index if not exists activity_events_session_start_idx
  on public.activity_events (session_id)
  where event_type = 'SESSION_START' and session_id is not null;

-- ============================================================
-- 2. Acesso
-- ============================================================

alter table public.activity_events enable row level security;

drop policy if exists activity_events_insert_own on public.activity_events;
create policy activity_events_insert_own on public.activity_events
  for insert to authenticated
  with check (user_id = auth.uid() and public.account_is_active());

drop policy if exists activity_events_select_own on public.activity_events;
create policy activity_events_select_own on public.activity_events
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists activity_events_select_admin on public.activity_events;
create policy activity_events_select_admin on public.activity_events
  for select to authenticated
  using (public.get_user_role(auth.uid()) = 'ADMIN');

-- Limpar o histórico de uma conta apagada é feito pelo `on delete cascade`;
-- apagar registos individuais é uma decisão de retenção da administração.
drop policy if exists activity_events_delete_admin on public.activity_events;
create policy activity_events_delete_admin on public.activity_events
  for delete to authenticated
  using (public.get_user_role(auth.uid()) = 'ADMIN');

grant select, insert, delete on public.activity_events to authenticated;

-- ============================================================
-- 3. A guarda
-- ============================================================

create or replace function public.admin_guard()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Só a administração pode consultar a actividade da academia.'
      using errcode = '42501';
  end if;
end;
$$;

comment on function public.admin_guard() is
  'Levanta 42501 quando quem chama não é ADMIN. Usada no início das funções de análise.';

revoke all on function public.admin_guard() from public;
grant execute on function public.admin_guard() to authenticated;

-- ============================================================
-- 4. Histórico real de entradas que já existe
-- ============================================================
-- `auth.sessions` guarda uma linha por sessão criada pelo GoTrue. É o único
-- registo de entradas que a academia tem do passado — o resto começa agora.

insert into public.activity_events (user_id, session_id, event_type, occurred_at, metadata)
select s.user_id, s.id, 'SESSION_START', s.created_at, jsonb_build_object('source', 'auth.sessions')
from auth.sessions s
join public.users u on u.id = s.user_id
on conflict do nothing;

-- ============================================================
-- 5. Tabela do diretório: uma linha por conta
-- ============================================================

create or replace function public.admin_users_activity(p_days integer default 30)
returns table (
  user_id uuid,
  sessions bigint,
  page_views bigint,
  active_days bigint,
  lessons_opened bigint,
  lessons_completed bigint,
  video_seconds bigint,
  last_seen timestamptz,
  last_path text,
  courses bigint
)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_since timestamptz := now() - make_interval(days => greatest(coalesce(p_days, 30), 1));
begin
  perform public.admin_guard();

  return query
  with ev as (
    select e.* from public.activity_events e where e.occurred_at >= v_since
  ),
  agg as (
    select
      ev.user_id,
      count(distinct ev.session_id) as sessions,
      count(*) filter (where ev.event_type = 'PAGE_VIEW') as page_views,
      count(distinct (ev.occurred_at at time zone 'UTC')::date) as active_days,
      count(distinct ev.entity_id) filter (where ev.event_type = 'LESSON_OPEN') as lessons_opened,
      count(distinct ev.entity_id) filter (where ev.event_type = 'LESSON_COMPLETE') as lessons_completed,
      coalesce(sum(ev.duration_seconds) filter (where ev.event_type = 'VIDEO_PROGRESS'), 0)::bigint as video_seconds,
      max(ev.occurred_at) as last_seen
    from ev
    group by ev.user_id
  ),
  ultimo_caminho as (
    select distinct on (e.user_id) e.user_id, e.path
    from public.activity_events e
    where e.event_type = 'PAGE_VIEW' and e.occurred_at >= v_since and e.path is not null
    order by e.user_id, e.occurred_at desc
  )
  select
    u.id,
    coalesce(agg.sessions, 0),
    coalesce(agg.page_views, 0),
    coalesce(agg.active_days, 0),
    coalesce(agg.lessons_opened, 0),
    coalesce(agg.lessons_completed, 0),
    coalesce(agg.video_seconds, 0),
    agg.last_seen,
    ultimo_caminho.path,
    (
      select count(*) from public.enrollments en
      where en.student_id = u.id and en.status = 'ACTIVE'
    )
  from public.users u
  left join agg on agg.user_id = u.id
  left join ultimo_caminho on ultimo_caminho.user_id = u.id;
end;
$$;

comment on function public.admin_users_activity(integer) is
  'Uma linha por conta com sessões, páginas, dias activos, aulas e tempo de vídeo no período. Só ADMIN.';

revoke all on function public.admin_users_activity(integer) from public, anon;
grant execute on function public.admin_users_activity(integer) to authenticated;

-- ============================================================
-- 6. A ficha de uma pessoa
-- ============================================================

create or replace function public.admin_user_insights(p_user_id uuid, p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_since timestamptz := now() - make_interval(days => greatest(coalesce(p_days, 30), 1));
begin
  perform public.admin_guard();

  return (
    with enr as (
      select e.course_id, e.status::text as status, e.progress_percent, e.data_inicio as enrolled_at
      from public.enrollments e
      where e.student_id = p_user_id
      union all
      select cs.course_id, se.status::text, null::integer, se.enrolled_at
      from public.section_enrollments se
      join public.course_sections cs on cs.id = se.section_id
      where se.student_id = p_user_id
    ),
    cursos as (
      select distinct on (enr.course_id)
        enr.course_id, enr.status, enr.progress_percent, enr.enrolled_at
      from enr
      order by enr.course_id, enr.progress_percent desc nulls last
    ),
    ev as (
      select e.* from public.activity_events e
      where e.user_id = p_user_id and e.occurred_at >= v_since
    ),
    dias as (
      select generate_series(
        (v_since at time zone 'UTC')::date,
        (now() at time zone 'UTC')::date,
        interval '1 day'
      )::date as dia
    )
    select jsonb_build_object(
      'profile', (
        select jsonb_build_object(
          'id', u.id,
          'name', u.nome_completo,
          'email', u.email,
          'role', u.role,
          'status', u.status,
          'status_text', u.status_text,
          'phone', u.telefone,
          'avatar', u.foto_perfil,
          'created_at', u.created_at,
          'must_change_password', u.must_change_password,
          'bio', (select p.biografia from public.profiles p where p.user_id = u.id limit 1),
          'last_sign_in_at', au.last_sign_in_at,
          'email_confirmed_at', au.email_confirmed_at
        )
        from public.users u
        left join auth.users au on au.id = u.id
        where u.id = p_user_id
      ),
      'totals', jsonb_build_object(
        'sessions', (select count(distinct ev.session_id) from ev),
        'page_views', (select count(*) from ev where ev.event_type = 'PAGE_VIEW'),
        'active_days', (select count(distinct (ev.occurred_at at time zone 'UTC')::date) from ev),
        'lessons_opened', (select count(distinct ev.entity_id) from ev where ev.event_type = 'LESSON_OPEN'),
        'lessons_completed', (
          select count(*) from public.lesson_progress lp
          where lp.student_id = p_user_id and lp.completed
        ),
        'video_seconds', (select coalesce(sum(ev.duration_seconds), 0) from ev where ev.event_type = 'VIDEO_PROGRESS'),
        'messages_sent', (
          select count(*) from public.messages m
          where m.sender_id = p_user_id and m.created_at >= v_since
        ),
        'first_seen', (select min(ev.occurred_at) from ev),
        'last_seen', greatest(
          (select max(ev.occurred_at) from ev),
          (select au.last_sign_in_at from auth.users au where au.id = p_user_id)
        ),
        'courses', (select count(*) from cursos),
        'courses_active', (select count(*) from cursos c where c.status = 'ACTIVE')
      ),
      'daily', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'day', d.dia,
              'sessions', (
                select count(distinct e.session_id) from ev e
                where (e.occurred_at at time zone 'UTC')::date = d.dia
              ),
              'page_views', (
                select count(*) from ev e
                where e.event_type = 'PAGE_VIEW'
                  and (e.occurred_at at time zone 'UTC')::date = d.dia
              ),
              'lessons', (
                select count(*) from ev e
                where e.event_type in ('LESSON_OPEN', 'LESSON_COMPLETE')
                  and (e.occurred_at at time zone 'UTC')::date = d.dia
              )
            )
            order by d.dia
          ),
          '[]'::jsonb
        )
        from dias d
      ),
      'hours', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'hour', h.hora,
              'count', (
                select count(*) from ev e where extract(hour from e.occurred_at)::int = h.hora
              )
            )
            order by h.hora
          ),
          '[]'::jsonb
        )
        from generate_series(0, 23) as h(hora)
      ),
      'weekdays', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'weekday', w.dia,
              'count', (
                select count(*) from ev e
                where extract(isodow from e.occurred_at)::int = w.dia
              )
            )
            order by w.dia
          ),
          '[]'::jsonb
        )
        from generate_series(1, 7) as w(dia)
      ),
      'paths', (
        select coalesce(
          jsonb_agg(jsonb_build_object('path', p.path, 'views', p.views) order by p.views desc),
          '[]'::jsonb
        )
        from (
          select e.path, count(*) as views
          from ev e
          where e.event_type = 'PAGE_VIEW' and e.path is not null
          group by e.path
          order by views desc
          limit 8
        ) p
      ),
      'courses', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'course_id', c.id,
              'title', c.title,
              'status', cursos.status,
              'enrolled_at', cursos.enrolled_at,
              'progress_percent', cursos.progress_percent,
              'lessons_total', (
                select count(*) from public.lessons l where l.course_id = c.id
              ),
              'lessons_completed', (
                select count(*)
                from public.lesson_progress lp
                join public.lessons l on l.id = lp.lesson_id
                where l.course_id = c.id and lp.student_id = p_user_id and lp.completed
              ),
              'lessons_opened', (
                select count(distinct e.entity_id)
                from public.activity_events e
                join public.lessons l on l.id = e.entity_id
                where e.user_id = p_user_id
                  and e.event_type = 'LESSON_OPEN'
                  and l.course_id = c.id
              ),
              'video_seconds', (
                select coalesce(sum(e.duration_seconds), 0)
                from public.activity_events e
                join public.lessons l on l.id = e.entity_id
                where e.user_id = p_user_id
                  and e.event_type = 'VIDEO_PROGRESS'
                  and l.course_id = c.id
              ),
              'last_activity', (
                select max(e.occurred_at)
                from public.activity_events e
                join public.lessons l on l.id = e.entity_id
                where e.user_id = p_user_id and l.course_id = c.id
              )
            )
            order by c.title
          ),
          '[]'::jsonb
        )
        from cursos
        join public.courses c on c.id = cursos.course_id
      ),
      'lessons', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'lesson_id', l.id,
              'title', l.titulo,
              'course_id', l.course_id,
              'course_title', c.title,
              'position', l.ordem,
              'duration', l.duracao,
              'status', l.status,
              'scheduled_at', l.scheduled_at,
              'opened', exists (
                select 1 from public.activity_events e
                where e.user_id = p_user_id and e.entity_id = l.id and e.event_type = 'LESSON_OPEN'
              ),
              'opened_at', (
                select max(e.occurred_at) from public.activity_events e
                where e.user_id = p_user_id and e.entity_id = l.id and e.event_type = 'LESSON_OPEN'
              ),
              'completed', exists (
                select 1 from public.lesson_progress lp
                where lp.student_id = p_user_id and lp.lesson_id = l.id and lp.completed
              ),
              'video_progress_seconds', (
                select coalesce(max(lp.video_progress_seconds), 0) from public.lesson_progress lp
                where lp.student_id = p_user_id and lp.lesson_id = l.id
              ),
              'watched_seconds', (
                select coalesce(sum(e.duration_seconds), 0) from public.activity_events e
                where e.user_id = p_user_id and e.entity_id = l.id and e.event_type = 'VIDEO_PROGRESS'
              )
            )
            order by c.title, l.ordem
          ),
          '[]'::jsonb
        )
        from public.lessons l
        join public.courses c on c.id = l.course_id
        where l.course_id in (select course_id from cursos)
      ),
      'attendance', (
        select jsonb_build_object(
          'total', count(*),
          'by_status', coalesce(jsonb_object_agg(status, quantidade), '{}'::jsonb)
        )
        from (
          select ar.status, count(*) as quantidade
          from public.attendance_records ar
          where ar.student_id = p_user_id
          group by ar.status
        ) s
      ),
      'grades', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'title', g.title,
              'score', g.score,
              'points_possible', g.points_possible,
              'status', g.status,
              'graded_at', g.graded_at
            )
            order by g.graded_at desc nulls last
          ),
          '[]'::jsonb
        )
        from (
          select a.title, ge.score, a.points_possible, ge.status, ge.graded_at
          from public.grade_entries ge
          left join public.assessments a on a.id = ge.assessment_id
          where ge.student_id = p_user_id
          order by ge.graded_at desc nulls last
          limit 40
        ) g
      ),
      'events', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', e.id,
              'type', e.event_type,
              'path', e.path,
              'entity_type', e.entity_type,
              'entity_id', e.entity_id,
              'duration', e.duration_seconds,
              'metadata', e.metadata,
              'at', e.occurred_at
            )
            order by e.occurred_at desc
          ),
          '[]'::jsonb
        )
        from (
          select a.* from public.activity_events a
          where a.user_id = p_user_id
          order by a.occurred_at desc
          limit 80
        ) e
      )
    )
  );
end;
$$;

comment on function public.admin_user_insights(uuid, integer) is
  'Ficha completa de uma conta: perfil, totais, série diária, horas, páginas, cursos, aulas, presenças, notas e últimos acontecimentos. Só ADMIN.';

revoke all on function public.admin_user_insights(uuid, integer) from public, anon;
grant execute on function public.admin_user_insights(uuid, integer) to authenticated;

-- ============================================================
-- 7. A academia inteira
-- ============================================================

create or replace function public.admin_activity_overview(p_days integer default 30)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_since timestamptz := now() - make_interval(days => greatest(coalesce(p_days, 30), 1));
begin
  perform public.admin_guard();

  return (
    with ev as (
      select e.* from public.activity_events e where e.occurred_at >= v_since
    ),
    dias as (
      select generate_series(
        (v_since at time zone 'UTC')::date,
        (now() at time zone 'UTC')::date,
        interval '1 day'
      )::date as dia
    ),
    por_utilizador as (
      select
        ev.user_id,
        count(distinct ev.session_id) as sessions,
        count(*) filter (where ev.event_type = 'PAGE_VIEW') as page_views,
        count(distinct ev.entity_id) filter (where ev.event_type = 'LESSON_OPEN') as lessons,
        coalesce(sum(ev.duration_seconds) filter (where ev.event_type = 'VIDEO_PROGRESS'), 0) as video_seconds,
        max(ev.occurred_at) as last_seen
      from ev
      group by ev.user_id
    )
    select jsonb_build_object(
      'totals', jsonb_build_object(
        'events', (select count(*) from ev),
        'sessions', (select count(distinct ev.session_id) from ev),
        'active_users', (select count(*) from por_utilizador),
        'page_views', (select count(*) from ev where ev.event_type = 'PAGE_VIEW'),
        'lessons_opened', (select count(distinct ev.entity_id) from ev where ev.event_type = 'LESSON_OPEN'),
        'lessons_completed', (select count(*) from ev where ev.event_type = 'LESSON_COMPLETE'),
        'video_seconds', (select coalesce(sum(ev.duration_seconds), 0) from ev where ev.event_type = 'VIDEO_PROGRESS'),
        'active_today', (
          select count(distinct ev.user_id) from ev
          where (ev.occurred_at at time zone 'UTC')::date = (now() at time zone 'UTC')::date
        ),
        'active_7d', (
          select count(distinct ev.user_id) from ev where ev.occurred_at >= now() - interval '7 days'
        ),
        'registered', (select count(*) from public.users),
        'new_users', (
          select count(*) from public.users u where u.created_at >= v_since
        )
      ),
      'daily', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'day', d.dia,
              'sessions', (
                select count(distinct e.session_id) from ev e
                where (e.occurred_at at time zone 'UTC')::date = d.dia
              ),
              'users', (
                select count(distinct e.user_id) from ev e
                where (e.occurred_at at time zone 'UTC')::date = d.dia
              )
            )
            order by d.dia
          ),
          '[]'::jsonb
        )
        from dias d
      ),
      'roles', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'role', r.role,
              'users', r.users,
              'active', r.active,
              'sessions', r.sessions
            )
            order by r.users desc
          ),
          '[]'::jsonb
        )
        from (
          select
            u.role,
            count(*) as users,
            count(pu.user_id) as active,
            coalesce(sum(pu.sessions), 0) as sessions
          from public.users u
          left join por_utilizador pu on pu.user_id = u.id
          group by u.role
        ) r
      ),
      'top_users', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'user_id', t.user_id,
              'name', t.name,
              'role', t.role,
              'sessions', t.sessions,
              'page_views', t.page_views,
              'lessons', t.lessons,
              'video_seconds', t.video_seconds,
              'last_seen', t.last_seen
            )
            order by t.sessions desc, t.page_views desc
          ),
          '[]'::jsonb
        )
        from (
          select
            pu.user_id, u.nome_completo as name, u.role,
            pu.sessions, pu.page_views, pu.lessons, pu.video_seconds, pu.last_seen
          from por_utilizador pu
          join public.users u on u.id = pu.user_id
          order by pu.sessions desc, pu.page_views desc
          limit 8
        ) t
      ),
      'hours', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'hour', h.hora,
              'count', (select count(*) from ev e where extract(hour from e.occurred_at)::int = h.hora)
            )
            order by h.hora
          ),
          '[]'::jsonb
        )
        from generate_series(0, 23) as h(hora)
      ),
      'courses', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'course_id', c.id,
              'title', c.title,
              'status', c.status,
              'students', (
                select count(*) from public.enrollments en
                where en.course_id = c.id and en.status = 'ACTIVE'
              ),
              'lessons', (select count(*) from public.lessons l where l.course_id = c.id),
              'lessons_completed', (
                select count(*)
                from public.lesson_progress lp
                join public.lessons l on l.id = lp.lesson_id
                where l.course_id = c.id and lp.completed
              ),
              'average_progress', (
                select round(avg(en.progress_percent)) from public.enrollments en
                where en.course_id = c.id and en.status = 'ACTIVE'
              )
            )
            order by c.title
          ),
          '[]'::jsonb
        )
        from public.courses c
      )
    )
  );
end;
$$;

comment on function public.admin_activity_overview(integer) is
  'Retrato da academia no período: totais, série diária, papéis, quem mais usa, horas de ponta e cursos. Só ADMIN.';

revoke all on function public.admin_activity_overview(integer) from public, anon;
grant execute on function public.admin_activity_overview(integer) to authenticated;

-- ============================================================
-- 8. Mapa de calor: 7 dias × 24 horas, em 168 linhas
-- ============================================================
-- O dashboard devolve os totais por dia e por hora em separado; para o mapa de
-- calor é preciso o cruzamento. Fazer 168 subconsultas no browser seria pior:
-- a base devolve a grelha inteira (com zeros) numa só chamada.

create or replace function public.admin_user_hour_matrix(p_user_id uuid, p_days integer default 30)
returns table (weekday integer, hour integer, events bigint)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_since timestamptz := now() - make_interval(days => greatest(coalesce(p_days, 30), 1));
begin
  perform public.admin_guard();

  return query
  select
    w.dia::integer,
    h.hora::integer,
    coalesce((
      select count(*)
      from public.activity_events e
      where e.user_id = p_user_id
        and e.occurred_at >= v_since
        and extract(isodow from e.occurred_at)::int = w.dia
        and extract(hour from e.occurred_at)::int = h.hora
    ), 0)
  from generate_series(1, 7) as w(dia)
  cross join generate_series(0, 23) as h(hora);
end;
$$;

comment on function public.admin_user_hour_matrix(uuid, integer) is
  'Grelha 7×24 de acontecimentos de uma conta, para o mapa de calor. Só ADMIN.';

revoke all on function public.admin_user_hour_matrix(uuid, integer) from public, anon;
grant execute on function public.admin_user_hour_matrix(uuid, integer) to authenticated;
