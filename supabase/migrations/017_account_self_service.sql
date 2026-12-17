-- =========================================================================
-- Conta: perfil do próprio, palavra-passe padrão e travão de suspensão
--
-- Contexto de produto (decidido pela academia):
--
--   1. A administração NÃO muda a palavra-passe de ninguém. Ao criar uma
--      conta entrega a palavra-passe padrão do sistema; a partir daí só o
--      dono da conta a pode trocar.
--   2. Só o utilizador autenticado edita o seu perfil — nome, telefone,
--      estado, descrição e fotografia. Nem a administração o faz por ele.
--   3. Uma conta suspensa não deve continuar a ler a base de dados só porque
--      já tinha sessão aberta.
-- =========================================================================

-- ── 1. Marca de palavra-passe por trocar ────────────────────────────────
-- Quem entra com a palavra-passe padrão vê um aviso e é levado a definir uma
-- nova. É um aviso de produto, não um controlo de autorização: quem quiser
-- contorná-lo contorna-o. O controlo real é a palavra-passe padrão ser
-- entregue em mão e trocada na primeira sessão.
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN public.users.must_change_password IS
  'Verdadeiro enquanto a conta usar a palavra-passe padrão entregue pela secretaria.';

-- ── 2. Estado do perfil ─────────────────────────────────────────────────
-- Frase curta que o próprio escreve ("A preparar o exame de dezembro").
-- Distinta de `status`, que é o estado da conta (ACTIVE/SUSPENDED) e só a
-- administração muda.
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS status_text TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_status_text_length'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_status_text_length
      CHECK (status_text IS NULL OR char_length(status_text) <= 80);
  END IF;
END $$;

COMMENT ON COLUMN public.users.status_text IS
  'Frase de estado escrita pelo próprio (máx. 80 caracteres). Não confundir com `status`.';

-- ── 3. O próprio edita o seu perfil ─────────────────────────────────────
-- As políticas existentes (`users_update_self_or_admin`) já deixam o dono
-- actualizar a sua linha, e o trigger `prevent_self_privilege_escalation`
-- impede que ele mexa em `role` ou `status`. Falta apenas garantir que a
-- descrição (biografia) também tem upsert próprio — está em `profiles`.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'profiles' AND policyname = 'profiles_upsert_own'
  ) THEN
    CREATE POLICY profiles_upsert_own ON public.profiles FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- ── 4. Conta activa: função de apoio ────────────────────────────────────
-- SECURITY DEFINER para poder ler `users` sem disparar a própria RLS (que
-- chamaria esta função outra vez). Ausência de linha conta como activa:
-- contas anteriores à coluna não podem ficar trancadas.
CREATE OR REPLACE FUNCTION public.account_is_active()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT u.status = 'ACTIVE' FROM public.users u WHERE u.id = auth.uid()),
    true
  );
$$;

REVOKE ALL ON FUNCTION public.account_is_active() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.account_is_active() TO authenticated;

-- ── 5. Travão nas políticas ─────────────────────────────────────────────
-- Política RESTRICTIVE: soma-se às permissivas em vez de as substituir. Uma
-- conta suspensa deixa de ler e escrever em TODAS as tabelas do schema, sem
-- ser preciso reescrever política nenhuma. Aplicada só a `authenticated`;
-- visitantes anónimos não são afectados.
DO $$
DECLARE
  tabela record;
BEGIN
  FOR tabela IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relrowsecurity
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS account_active_guard ON public.%I', tabela.relname);
    EXECUTE format(
      'CREATE POLICY account_active_guard ON public.%I AS RESTRICTIVE FOR ALL TO authenticated '
      'USING (public.account_is_active()) WITH CHECK (public.account_is_active())',
      tabela.relname
    );
  END LOOP;
END $$;

-- ── 6. Nota de manutenção ───────────────────────────────────────────────
-- A partir daqui, qualquer tabela nova em `public` com RLS fica SEM o
-- travão até lhe ser aplicada a política `account_active_guard`. O copy-paste
-- é o preço de não haver políticas geradas por trigger; está escrito aqui e
-- em DESIGN.md para não se perder.
