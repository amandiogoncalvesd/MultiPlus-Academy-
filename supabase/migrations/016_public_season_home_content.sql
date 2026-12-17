-- =========================================================================
-- Conteúdo sazonal da página inicial (época de Natal)
--
-- Contexto: a página inicial deixou de ter texto fixo. Entre 12 de dezembro
-- e 15 de janeiro apresenta apenas arte e a saudação; o que a academia quiser
-- dizer aos visitantes é escrito pela administração e guardado aqui. Fora da
-- época, estes campos ficam guardados mas não são mostrados.
--
-- NOTA: a garantia de que o anónimo não lê a tabela só ficou verdadeira com
-- a migração 018, que removeu uma política `USING (true)` anterior. Ler as
-- duas antes de mexer em permissões desta tabela.
--
-- Privacidade: a tabela guarda também `contacto` e `dominio`, de uso interno.
-- O visitante anónimo NÃO recebe SELECT na tabela: lê uma vista que projecta
-- só estes cinco campos. Assim o que é público é uma lista fechada e não um
-- efeito colateral de abrir a tabela.
--
-- A escrita continua fechada à política existente
-- `institution_settings_admin_manage` (só ADMIN).
-- =========================================================================

-- ── 1. Campos de época ──────────────────────────────────────────────────
ALTER TABLE public.institution_settings
  ADD COLUMN IF NOT EXISTS season_greeting   TEXT,
  ADD COLUMN IF NOT EXISTS season_lead       TEXT,
  ADD COLUMN IF NOT EXISTS season_cta_label  TEXT,
  ADD COLUMN IF NOT EXISTS season_cta_href   TEXT,
  ADD COLUMN IF NOT EXISTS season_closing    TEXT;

-- Comentários na própria base: quem abrir o painel da administração sabe o que
-- cada campo faz sem procurar no código.
COMMENT ON COLUMN public.institution_settings.season_greeting  IS 'Linha de boas-vindas da página inicial sazonal. Vazio = "Feliz Natal".';
COMMENT ON COLUMN public.institution_settings.season_lead      IS 'Frase curta sob a saudação. Vazio = página sem frase.';
COMMENT ON COLUMN public.institution_settings.season_cta_label IS 'Rótulo do botão principal. Vazio = botão "Inscrever-me" do sistema.';
COMMENT ON COLUMN public.institution_settings.season_cta_href  IS 'Destino do botão: rota interna (/programas) ou URL completo.';
COMMENT ON COLUMN public.institution_settings.season_closing   IS 'Frase de fecho, sobre a janela acesa. Vazio = sem fecho.';

-- Limite de tamanho: é uma página, não um artigo. Protege a montra de texto
-- colado por engano e mantém o desenho intacto.
ALTER TABLE public.institution_settings
  DROP CONSTRAINT IF EXISTS institution_settings_season_lengths;
ALTER TABLE public.institution_settings
  ADD CONSTRAINT institution_settings_season_lengths CHECK (
    (season_greeting  IS NULL OR char_length(season_greeting)  <= 60)  AND
    (season_lead      IS NULL OR char_length(season_lead)      <= 180) AND
    (season_cta_label IS NULL OR char_length(season_cta_label) <= 40)  AND
    (season_cta_href  IS NULL OR char_length(season_cta_href)  <= 300) AND
    (season_closing   IS NULL OR char_length(season_closing)   <= 120)
  );

-- ── 2. Leitura pública, mas só do que é público ─────────────────────────
-- A tabela guarda também `contacto` e `dominio`, de uso interno. Um visitante
-- anónimo não pode lê-los; por isso não se abre a tabela — expõe-se uma vista
-- que projecta apenas as cinco colunas da página.
--
-- A vista corre com os privilégios do seu dono (o papel da migração), o que
-- atravessa a RLS da tabela base; o anónimo nunca recebe SELECT na tabela, só
-- na vista. Assim o que é publicado é exactamente o que está definido abaixo,
-- e acrescentar uma coluna à tabela não a torna pública por acidente.
CREATE OR REPLACE VIEW public.public_season_content AS
SELECT
  id,
  season_greeting,
  season_lead,
  season_cta_label,
  season_cta_href,
  season_closing
FROM public.institution_settings
WHERE id = 1;

REVOKE ALL ON public.public_season_content FROM PUBLIC;
GRANT SELECT ON public.public_season_content TO anon, authenticated;

-- A leitura da tabela base continua fechada a visitantes anónimos: não se
-- cria política para `anon` nem para `authenticated` alunos. A equipa lê pelo
-- painel, já coberto por `institution_settings_admin_manage`.
--
-- Nota de manutenção: qualquer coluna nova em `institution_settings` NÃO fica
-- pública por isso — a vista acima é uma lista fechada de colunas. Tornar um
-- campo público exige acrescentá-lo aqui de propósito.

-- PostgREST expõe a vista como `public_season_content`; recarregar o esquema
-- é feito pelo Supabase ao aplicar a migração.
COMMENT ON VIEW public.public_season_content IS
  'Campos da página inicial sazonal, os únicos visíveis a visitantes anónimos.';
