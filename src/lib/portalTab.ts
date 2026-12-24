/**
 * O separador do painel vive no endereço.
 *
 * Antes, `/aluno` abria sempre no início: quem estava nas mensagens e
 * recarregava o browser perdia o sítio onde estava. O separador passa a ir no
 * `?tab=`, o que também torna cada ecrã do painel um link que se pode guardar.
 *
 * Regras:
 *  - só entra um separador que exista naquele painel (um `?tab=` inventado cai
 *    no inicial);
 *  - `replaceState`, não `pushState`: mudar de separador não deve encher o
 *    histórico do browser, o botão «voltar» continua a sair do painel;
 *  - o `hash` e os restantes parâmetros ficam como estavam.
 */

const PARAM = 'tab';
const SAFE = /^[a-z0-9-]{1,32}$/;

export function readTabParam(search: string = typeof window === 'undefined' ? '' : window.location.search): string | null {
  try {
    const value = new URLSearchParams(search).get(PARAM);
    return value && SAFE.test(value) ? value : null;
  } catch {
    return null;
  }
}

/** Separador inicial: o pedido explícito, senão o do endereço, senão o de origem. */
export function resolveTab<T extends string>(
  allowed: readonly T[],
  provided: string | null | undefined,
  fallback: T,
  search?: string,
): T {
  for (const candidate of [provided, readTabParam(search)]) {
    if (candidate && (allowed as readonly string[]).includes(candidate)) {
      return candidate as T;
    }
  }
  return fallback;
}

/** Mantém o endereço a par do separador activo. */
export function syncTabParam(tab: string, fallback: string): void {
  if (typeof window === 'undefined') return;

  try {
    const url = new URL(window.location.href);
    if (tab === fallback) url.searchParams.delete(PARAM);
    else url.searchParams.set(PARAM, tab);

    const next = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next === current) return;

    window.history.replaceState(window.history.state, '', next);
  } catch {
    /* ambiente sem History API — o painel funciona, só não guarda o separador */
  }
}
