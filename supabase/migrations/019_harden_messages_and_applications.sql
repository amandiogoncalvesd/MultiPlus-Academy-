-- 019 — Guardas saídas da auditoria de Dezembro (funções e RLS).
--
-- Três coisas foram verificadas na base de produção e só uma precisou de
-- correcção; fica tudo escrito para o próximo que lá for mexer.

-- ---------------------------------------------------------------------------
-- 1) Uma mensagem enviada não se reescreve.
--
-- A política `Marcar mensagem lida` deixa remetente e destinatário fazerem
-- UPDATE na linha. Sem guarda, isso também deixava ambos mudarem o texto, o
-- destinatário ou o reencaminhamento — ou seja, qualquer um podia reescrever o
-- histórico da conversa depois de enviada. Passa a só se aceitar a marca de
-- leitura (`lido`, `status`); o resto fica congelado. Administradores e o
-- service role (que não tem `auth.uid()`) continuam a poder corrigir.
create or replace function public.guard_message_content()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if auth.uid() is not null and coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    if new.sender_id is distinct from old.sender_id
       or new.receiver_id is distinct from old.receiver_id
       or new.texto is distinct from old.texto
       or new.voice_data is distinct from old.voice_data
       or new.forwarded_from is distinct from old.forwarded_from then
      raise exception 'Uma mensagem enviada só pode ser marcada como lida.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end
$fn$;

drop trigger if exists messages_guard_content on public.messages;
create trigger messages_guard_content
  before update on public.messages
  for each row execute function public.guard_message_content();

-- ---------------------------------------------------------------------------
-- 2) A candidatura pública só nasce PENDING.
--
-- `applications_public_insert` aceitava a linha inteira. Bastava abrir o
-- cliente com a chave pública e inserir `status: 'ACCEPTED'` para a candidatura
-- aparecer como aceite na secretaria. O estado passa a ser sempre PENDING na
-- entrada; quem mexe nele é a gestão, com a política de administrador.
alter policy applications_public_insert on public.applications
  with check (status = 'PENDING');

-- ---------------------------------------------------------------------------
-- 3) Nada a fazer em `users`: `users_update_self_or_admin` permite a qualquer
-- conta editar a própria linha, mas o gatilho `trg_prevent_self_privilege_escalation`
-- (que já existia) recusa mudar `role` ou `status` sem papel ADMIN. Verificado
-- com a sessão de um aluno: a tentativa devolve «Não é permitido alterar o
-- próprio papel ou estado da conta». Registado aqui para não se voltar a
-- «descobrir» isto nem se acrescentar um gatilho a dobrar.
