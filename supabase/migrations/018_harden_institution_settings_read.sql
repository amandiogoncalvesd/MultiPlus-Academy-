-- =========================================================================
-- Fecho de uma fuga de leitura na configuração institucional
--
-- A migração 016 assumia que a tabela `institution_settings` não estava
-- aberta a visitantes anónimos — e não estava, para a política que 016
-- conhecia. Mas o banco tinha outra, anterior, com `qual = true`:
--
--     institution_settings_select_all  FOR SELECT USING (true)  TO public
--
-- `TO public` inclui `anon`. Qualquer visitante lia a linha inteira —
-- incluindo `contacto` e `dominio`, que são de uso interno — e a vista
-- `public_season_content` não protegia nada, porque a tabela base já estava
-- aberta por outro lado.
--
-- Confirmado no banco antes de corrigir: como `anon`, a tabela devolvia 1
-- linha e a vista devolvia 1. Depois desta migração: tabela 0, vista 1.
--
-- Nada no cliente público lê a tabela: só o painel de administração. A vista
-- continua a servir a página inicial.
-- =========================================================================

-- A leitura aberta. É esta que expõe `contacto` e `dominio`.
DROP POLICY IF EXISTS institution_settings_select_all ON public.institution_settings;

-- Duas políticas iguais para a mesma coisa (`institution_settings_manage_admin`
-- e `institution_settings_admin_manage`, ambas ALL com a verificação de ADMIN).
-- Fica uma: duas cópias da mesma regra fazem pensar que se alterou a outra.
DROP POLICY IF EXISTS institution_settings_manage_admin ON public.institution_settings;

COMMENT ON POLICY institution_settings_staff_select ON public.institution_settings IS
  'ADMIN e PROFESSOR leem a configuração institucional no painel. Visitantes anónimos leem apenas a vista public_season_content.';

-- Nota para quem acrescentar políticas aqui: uma política `FOR SELECT
-- USING (true) TO public` abre a tabela a anónimos. Se o objectivo é mostrar
-- um campo na página pública, o caminho é a vista, não a tabela.
