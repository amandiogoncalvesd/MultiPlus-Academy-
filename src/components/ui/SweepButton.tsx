// From Uiverse.io by Dashrath-Sharma - https://uiverse.io/Dashrath-Sharma/heavy-squid-49
// MIT License, Copyright (c) Dashrath-Sharma (Dashrath Sharma)

import type { ButtonHTMLAttributes } from 'react';

/**
 * Botão de lavagem dupla.
 *
 * Origem: "heavy-squid-49" (Uiverse). O efeito é uma barra que sobe e se
 * alarga em duas vagas: o amarelo entra primeiro e depressa, o azul segue-o
 * com atraso e fica aquém dos 100% — daí a faixa de amarelo que sobrevive à
 * direita. É esse desencontro que dá carácter; mantive os tempos todos
 * (350 ms / 650 ms / 175 ms) e o atraso de 650 ms na cor do texto, sem os
 * quais o efeito perde a cadência.
 *
 * As cores são as da origem, não as da casa. Este botão não usa a paleta do
 * projeto de propósito: é uma peça trazida com o seu próprio vestido. Quem o
 * usar deve colocá-lo num sítio onde essa cor seja uma decisão.
 */

type SweepButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function SweepButton({ className = '', type = 'button', children = 'Button', ...rest }: SweepButtonProps) {
  return (
    <button type={type} className={`mp-sweep ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}

export default SweepButton;
