import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SplashScreen from './SplashScreen';

describe('SplashScreen', () => {
  it('anuncia o carregamento a leitores de ecrã', () => {
    render(<SplashScreen />);
    expect(screen.getByText('MultiPlus Academy está a carregar.')).toBeInTheDocument();
  });

  it('mostra cinco lombadas e a legenda pedida', () => {
    const { container } = render(<SplashScreen label="A carregar o painel…" />);
    expect(container.querySelectorAll('.mp-spines__book')).toHaveLength(5);
    expect(screen.getByText('A carregar o painel…')).toBeInTheDocument();
  });

  it('esconde as lombadas da árvore de acessibilidade', () => {
    const { container } = render(<SplashScreen />);
    const spines = container.querySelector('.mp-spines');
    expect(spines).toHaveAttribute('aria-hidden', 'true');
  });
});
