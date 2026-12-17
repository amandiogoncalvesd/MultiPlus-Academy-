// From Uiverse.io by meermubashar - https://uiverse.io/meermubashar/rotten-swan-33
// MIT License, Copyright (c) meermubashar (Meer Mubashar ✪)

import type { ButtonHTMLAttributes } from 'react';

/**
 * Botão de barra que alastra.
 *
 * Origem: "rotten-swan-33" (Uiverse). Uma barra branca de 5 px à esquerda que,
 * no hover, come o botão todo e obriga o texto a virar preto. A serifa Times
 * é da origem — dá-lhe um ar de bilhete impresso que a Manrope da casa não
 * reproduz.
 *
 * ATENÇÃO: o texto é branco sobre fundo transparente. Este botão só existe
 * sobre superfície escura; sobre o papel do projeto fica invisível até ao
 * hover. Quem o montar tem de lhe dar um fundo escuro à volta.
 */

type BarRevealButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function BarRevealButton({
  className = '',
  type = 'button',
  children = 'Button',
  ...rest
}: BarRevealButtonProps) {
  return (
    <button type={type} className={`mp-barfill ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}

export default BarRevealButton;
