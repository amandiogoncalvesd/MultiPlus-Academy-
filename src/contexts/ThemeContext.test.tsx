import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider, useTheme } from './ThemeContext';

/**
 * O contrato do tema: claro por omissão, memória entre visitas, e nada a
 * piscar no primeiro paint. A regra do claro-por-omissão é produto, não
 * detalhe técnico — por isso é testada.
 */

function Sonda() {
  const { isDarkMode, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      {isDarkMode ? 'escuro' : 'claro'}
    </button>
  );
}

const originalTheme = document.documentElement.className;

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.className = '';
  document.documentElement.style.colorScheme = '';
});

afterEach(() => {
  document.documentElement.className = originalTheme;
  window.localStorage.clear();
});

describe('ThemeContext', () => {
  it('abre em modo claro mesmo que o sistema prefira escuro', () => {
    // O sistema diz "escuro"; a casa diz "claro". A casa ganha.
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: query.includes('dark'),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });

    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>,
    );

    expect(screen.getByRole('button')).toHaveTextContent('claro');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('guarda a escolha e volta a lê-la na visita seguinte', () => {
    const { unmount } = render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>,
    );

    fireEvent.click(screen.getByRole('button'));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('multiplus_theme')).toBe('dark');

    unmount();
    document.documentElement.className = '';

    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>,
    );
    expect(screen.getByRole('button')).toHaveTextContent('escuro');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('trata lixo no armazenamento como modo claro', () => {
    window.localStorage.setItem('multiplus_theme', 'sepia');

    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>,
    );

    expect(screen.getByRole('button')).toHaveTextContent('claro');
  });
});
