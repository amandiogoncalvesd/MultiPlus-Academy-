import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import Navbar from './Navbar';
import { ThemeProvider } from '../contexts/ThemeContext';

vi.mock('./auth/AuthProvider', () => ({ useAuth: () => ({ user: null, signOut: vi.fn() }) }));

// A barra usa o interruptor de tema, que precisa do provider — como em produção.
const renderNavbar = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Navbar', () => {
  it('expõe a navegação pública com estado atual e um único CTA principal', () => {
    renderNavbar(<Navbar currentPage="home" setCurrentPage={vi.fn()} onOpenSignUp={vi.fn()} />);

    const nav = screen.getByRole('navigation', { name: /navegação principal/i });
    expect(nav).toBeInTheDocument();

    ['Programas', 'Formadora', 'A academia', 'Contactos'].forEach((label) => {
      expect(screen.getAllByRole('button', { name: label }).length).toBeGreaterThan(0);
    });

    // Apenas uma ação dourada (candidatura) em desktop.
    expect(screen.getByRole('button', { name: /candidatar-me/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /whatsapp/i })).not.toBeInTheDocument();
  });

  it('navega para a página escolhida', () => {
    const setCurrentPage = vi.fn();
    renderNavbar(<Navbar currentPage="home" setCurrentPage={setCurrentPage} onOpenSignUp={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Programas' })[0]);
    expect(setCurrentPage).toHaveBeenCalledWith('courses');
  });

  it('abre o menu móvel e fecha com Escape', () => {
    renderNavbar(<Navbar currentPage="home" setCurrentPage={vi.fn()} onOpenSignUp={vi.fn()} />);
    const toggle = screen.getByRole('button', { name: /abrir menu/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: /menu de navegação/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog', { name: /menu de navegação/i })).not.toBeInTheDocument();
  });
});
