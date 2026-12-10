/**
 * Regras de tempo do ecrã de carregamento.
 *
 * O problema: numa ligação rápida o React monta em poucos milissegundos e o
 * splash desaparecia antes de ser visto — não comunicava nada e funcionava
 * como um piscar de olhos.
 *
 * A regra: o splash está SEMPRE visível durante `MIN_VISIBLE_MS`, contados a
 * partir do momento em que a página começou a navegar (não de quando o React
 * ficou pronto). Se a app já estiver pronta antes disso, espera-se o resto;
 * se estiver mais lenta, não se acrescenta atraso nenhum.
 *
 * O valor está replicado em `index.html` (onde o splash é pintado antes do
 * bundle) e em `src/main.tsx`. Ao alterar aqui, altere também lá — há um
 * comentário em cada sítio a apontar para este ficheiro.
 */

/** Tempo mínimo, em ms, durante o qual o ecrã de carregamento é mostrado. */
export const MIN_VISIBLE_MS = 1500;

/**
 * Duração da animação de saída (fade). Tem de coincidir com a transição
 * definida no CSS de `.mp-boot` em `index.html`.
 */
export const FADE_OUT_MS = 260;

/**
 * Devolve o atraso que falta para cumprir o tempo mínimo, medido a partir do
 * início da navegação (`performance.timeOrigin`).
 *
 * Se a página já está aberta há mais tempo do que o mínimo, devolve 0 — não se
 * atrasa artificialmente um carregamento que já foi lento.
 */
export function remainingSplashTime(now: number = Date.now()): number {
  // performance.timeOrigin é o início da navegação; Date.now() é o relógio
  // de parede. Numa navegação normal timeOrigin <= Date.now().
  const navigationStartedAt =
    (typeof performance !== 'undefined' ? performance.timeOrigin : undefined) || now;
  // Nunca negativo: se o relógio estiver desalinhado (fuso, mock, ajuste do
  // sistema), um `elapsed` negativo faria o splash durar MAIS que o mínimo.
  const elapsed = Math.max(0, now - navigationStartedAt);
  return Math.max(0, MIN_VISIBLE_MS - elapsed);
}
