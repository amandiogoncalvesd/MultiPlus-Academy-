/**
 * Neve — textura, não conteúdo.
 *
 * Não há um elemento por floco: são quatro camadas de gradientes repetidos,
 * animados em `transform` (composto, sem layout). Uma única div, decorativa,
 * escondida dos leitores de ecrã e desligada com movimento reduzido — a
 * regra está em `.mp-x-snow`, em `index.css`.
 *
 * `pointer-events: none` vem do CSS e não do wrapper: a neve cobre a hero,
 * e o botão por baixo tem de continuar clicável.
 */

interface SnowProps {
  className?: string;
}

export default function Snow({ className = '' }: SnowProps) {
  return <div className={`mp-x-snow ${className}`.trim()} aria-hidden="true" />;
}
