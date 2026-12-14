/**
 * Época de Natal — janela de vigência e contagem decrescente.
 *
 * A época decorre de 12 de dezembro a 15 de janeiro, ambos inclusive. O dia de
 * Natal é sempre `25 de dezembro` do ano em curso; em janeiro, o próximo Natal
 * já é o do ano seguinte, e é esse que se conta. Um número nunca é escrito à
 * mão: sai sempre de `Date`.
 */

/** Mês/dia de início (dezembro) e de fim (janeiro), inclusivos. */
const SEASON_START = { month: 11, day: 12 } as const;
const SEASON_END = { month: 0, day: 15 } as const;

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Verdadeiro dentro da época, incluindo os dois dias-limite. */
export function isChristmasSeason(now: Date = new Date()): boolean {
  const month = now.getMonth();
  const day = now.getDate();
  if (month === SEASON_START.month) return day >= SEASON_START.day;
  if (month === SEASON_END.month) return day <= SEASON_END.day;
  return false;
}

/** 25 de dezembro do ano de `now`, ou do seguinte quando já passou. */
export function nextChristmas(from: Date = new Date()): Date {
  const year = from.getMonth() === 11 && from.getDate() > 25 ? from.getFullYear() + 1 : from.getFullYear();
  return new Date(year, 11, 25, 0, 0, 0, 0);
}

/**
 * Diferença até ao dia de Natal, arredondada para baixo ao segundo.
 * Nunca negativa: no próprio dia devolve zeros.
 */
export function countdownToChristmas(from: Date = new Date()): Countdown {
  const target = nextChristmas(from);
  const total = Math.max(0, target.getTime() - from.getTime());
  const totalSeconds = Math.floor(total / 1000);
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}

/**
 * Já passou o dia de Natal mas ainda estamos na época (26 de dezembro a 15 de
 * janeiro)? É o que separa "Feliz Natal" de "Foi Natal".
 */
export function isAfterChristmas(now: Date = new Date()): boolean {
  return isChristmasSeason(now) && now.getMonth() === 11 && now.getDate() > 25;
}

/**
 * Quanto falta até à próxima meia-noite. A página usa-o para reavaliar
 * `isAfterChristmas` sem gastar um intervalo por segundo: um único prazo,
 * renovado quando dispara.
 */
export function msUntilMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, next.getTime() - now.getTime());
}
