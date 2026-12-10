import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StudentBottomNav from './portal/StudentBottomNav';

const baseProps = {
  activeTab: 'dashboard' as const,
  setActiveTab: vi.fn(),
  setCurrentPage: vi.fn(),
  unreadMessagesCount: 0,
};

describe('StudentBottomNav', () => {
  it('expõe cinco destinos com o ativo marcado', () => {
    render(<StudentBottomNav {...baseProps} />);
    const nav = screen.getByRole('navigation', { name: /navegação rápida/i });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(5);
    expect(screen.getByRole('button', { name: /início/i })).toHaveAttribute('aria-current', 'page');
  });

  it('muda de aba sem sair do painel', async () => {
    const user = userEvent.setup();
    const setActiveTab = vi.fn();
    render(<StudentBottomNav {...baseProps} setActiveTab={setActiveTab} />);
    await user.click(screen.getByRole('button', { name: /aulas/i }));
    expect(setActiveTab).toHaveBeenCalledWith('courses');
  });

  it('leva às mensagens pela página, não pela aba', async () => {
    const user = userEvent.setup();
    const setCurrentPage = vi.fn();
    render(<StudentBottomNav {...baseProps} setCurrentPage={setCurrentPage} />);
    await user.click(screen.getByRole('button', { name: /mensagens/i }));
    expect(setCurrentPage).toHaveBeenCalledWith('messages');
  });

  it('mostra o número de não lidas com texto acessível', () => {
    render(<StudentBottomNav {...baseProps} unreadMessagesCount={3} />);
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText(/mensagens não lidas/i)).toBeInTheDocument();
  });

  it('compacta contagens acima de nove', () => {
    render(<StudentBottomNav {...baseProps} unreadMessagesCount={12} />);
    expect(screen.getByText('9+')).toBeInTheDocument();
  });
});
