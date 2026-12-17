import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SweepButton } from './SweepButton';
import { BarRevealButton } from './BarRevealButton';
import { TrackedButton } from './TrackedButton';

/**
 * Os três botões do Uiverse são sobretudo CSS. O que o teste guarda é o
 * contrato de React que o CSS não garante: continuam a ser `<button>` de
 * verdade, com rótulo acessível, `type="button"` por omissão (para não
 * submeterem formulários sem querer) e o `onClick` a chegar ao sítio.
 */

const BOTOES = [
  { nome: 'SweepButton', Componente: SweepButton, classe: 'mp-sweep' },
  { nome: 'BarRevealButton', Componente: BarRevealButton, classe: 'mp-barfill' },
  { nome: 'TrackedButton', Componente: TrackedButton, classe: 'mp-track' },
] as const;

describe.each(BOTOES)('$nome', ({ Componente, classe }) => {
  it('é um botão com o rótulo que recebe', () => {
    render(<Componente>Pedir informação</Componente>);
    expect(screen.getByRole('button', { name: 'Pedir informação' })).toHaveClass(classe);
  });

  it('não submete formulários por omissão', () => {
    render(<Componente>Pedir</Componente>);
    expect(screen.getByRole('button', { name: 'Pedir' })).toHaveAttribute('type', 'button');
  });

  it('entrega o clique a quem o monta', async () => {
    const onClick = vi.fn();
    render(<Componente onClick={onClick}>Pedir</Componente>);

    await userEvent.click(screen.getByRole('button', { name: 'Pedir' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('junta classes de fora em vez de as substituir', () => {
    render(<Componente className="shrink-0">Pedir</Componente>);
    expect(screen.getByRole('button', { name: 'Pedir' })).toHaveClass(classe, 'shrink-0');
  });
});
