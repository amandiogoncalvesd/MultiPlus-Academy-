/**
 * Guardar automático, com estado à vista.
 *
 * «Guardar» à espera de um clique é uma promessa que falha em silêncio: quem
 * escreve 20 minutos e fecha o separador perde tudo, e ninguém avisou. O plano
 * (§5) pede gravação automática com o estado escrito — «a guardar…», «guardado
 * há 2 min» — não um ponto verde sem legenda.
 *
 * A etiqueta é uma função pura do estado e do relógio, por isso se testa sem
 * esperar dois minutos.
 */

export type AutosaveState =
  | { status: 'idle' }
  | { status: 'dirty' }
  | { status: 'saving' }
  | { status: 'saved'; at: number }
  | { status: 'error'; at: number };

export const IDLE: AutosaveState = { status: 'idle' };

/** Há quanto tempo, em palavras. Datas absolutas só depois de um dia. */
export function timeAgo(at: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000));
  if (seconds < 45) return 'agora mesmo';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'ontem' : `há ${days} dias`;
}

/**
 * A frase do estado. Vazia quando não há nada a dizer — um editor que ainda não
 * foi tocado não precisa de anunciar que está limpo.
 */
export function savedLabel(state: AutosaveState, now: number): string {
  switch (state.status) {
    case 'idle':
      return '';
    case 'dirty':
      return 'Alterações por guardar';
    case 'saving':
      return 'A guardar…';
    case 'saved':
      return `Guardado ${timeAgo(state.at, now)}`;
    case 'error':
      return `Não foi possível guardar (${timeAgo(state.at, now)}). Tente outra vez`;
    default:
      return '';
  }
}

/** O que os leitores de ecrã ouvem: a mesma verdade, sem depender de cor. */
export function autosaveUrgency(state: AutosaveState): 'polite' | 'assertive' {
  return state.status === 'error' ? 'assertive' : 'polite';
}
