// From Uiverse.io by barisdogansutcu - https://uiverse.io/barisdogansutcu/fuzzy-bullfrog-72
// MIT License, Copyright (c) barisdogansutcu (Barış Doğan Sütçü)

import type { ButtonHTMLAttributes } from 'react';

/**
 * Botão de letras que se abrem.
 *
 * Origem: "fuzzy-bullfrog-72" (Uiverse). Pílula branca que, no hover, alarga o
 * espacejamento das letras de 1,5 para 3 px, fica roxa e acende uma sombra
 * violeta; no clique desce 10 px e apaga a sombra, como se tivesse assentado.
 * Mantive os três estados e o `transition: 100ms` do clique, que é o que faz o
 * movimento parecer físico e não decorativo.
 *
 * Nota: a pílula conta com `text-transform: uppercase` para se ler como um
 * rótulo curto. Frases longas ficam enormes — este botão pede uma ou duas
 * palavras.
 */

type TrackedButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function TrackedButton({
  className = '',
  type = 'button',
  children = 'Button',
  ...rest
}: TrackedButtonProps) {
  return (
    <button type={type} className={`mp-track ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}

export default TrackedButton;
