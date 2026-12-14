/**
 * Conteúdo da página inicial na época de Natal.
 *
 * A pedagogia da página: a administração escreve aqui o que quer dizer aos
 * visitantes — e nada mais. Não há texto de marketing no código; não há
 * frases de preenchimento; quando os campos estão vazios, o que fica é a
 * arte e a saudação. É assim de propósito: o vazio é o estado por omissão,
 * e o conteúdo é o que a academia publicar.
 *
 * Fonte dos dados: vista `public_season_content` (migração 016), a única
 * superfície da tabela `institution_settings` aberta a visitantes anónimos —
 * e apenas com os cinco campos da página. Enquanto a migração não estiver
 * aplicada em produção, a leitura devolve vazio sem ruído e a página
 * apresenta-se apenas com a arte, que é o estado desenhado de propósito.
 */

import { supabase } from '../../lib/supabase/client';

/** Campos que a página inicial sazonal sabe apresentar. */
export interface SeasonContent {
  /** Linha de boas-vindas. Por omissão: "Feliz Natal". */
  greeting: string | null;
  /** Frase curta sob a saudação. Opcional. */
  lead: string | null;
  /** Rótulo da ação principal. Nulo = sem botão. */
  ctaLabel: string | null;
  /** Destino da ação. Pode ser uma rota (`/programas`) ou um URL completo. */
  ctaHref: string | null;
  /** Fecho da página, sobre a janela acesa. Opcional. */
  closing: string | null;
}

export const EMPTY_SEASON_CONTENT: SeasonContent = {
  greeting: null,
  lead: null,
  ctaLabel: null,
  ctaHref: null,
  closing: null,
};

interface Row {
  season_greeting?: string | null;
  season_lead?: string | null;
  season_cta_label?: string | null;
  season_cta_href?: string | null;
  season_closing?: string | null;
}

/** Texto já aparado; vazio vira `null` para a página poder decidir não mostrar. */
function clean(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Lê o conteúdo de época publicado pela administração.
 *
 * Nunca falha para o utilizador: erro, tabela em falta ou política de acesso
 * fechada devolvem o conteúdo vazio. A página inicial tem de abrir sempre —
 * é a montra, e uma montra em branco por causa de uma coluna que ainda não
 * existe seria pior do que uma montra só com arte.
 */
export async function fetchSeasonContent(): Promise<SeasonContent> {
  try {
    const { data, error } = await supabase
      .from('public_season_content')
      .select('season_greeting, season_lead, season_cta_label, season_cta_href, season_closing')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) return EMPTY_SEASON_CONTENT;

    const row = data as Row;
    return {
      greeting: clean(row.season_greeting),
      lead: clean(row.season_lead),
      ctaLabel: clean(row.season_cta_label),
      ctaHref: clean(row.season_cta_href),
      closing: clean(row.season_closing),
    };
  } catch {
    return EMPTY_SEASON_CONTENT;
  }
}
