import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthGuard from './AuthGuard';

/**
 * O que acontece a quem recarrega a página com a ligação instável.
 *
 * Antes: a leitura do perfil falhava, o `user` ficava nulo e o guarda mandava a
 * pessoa para o login — parecia que tinha sido expulsa da conta. Agora a sessão
 * mantém-se e o ecrã oferece repetir.
 */

const retrySession = vi.fn().mockResolvedValue(undefined);
let authState: {
  user: { id: string } | null;
  loading: boolean;
  sessionError: string | null;
} = { user: null, loading: false, sessionError: null };

vi.mock('./AuthProvider', () => ({
  useAuth: () => ({
    ...authState,
    retrySession,
  }),
}));

describe('AuthGuard', () => {
  it('com sessão confirmada, mostra a página', () => {
    authState = { user: { id: 'u1' }, loading: false, sessionError: null };
    render(
      <AuthGuard setCurrentPage={vi.fn()}>
        <p>Painel aberto</p>
      </AuthGuard>,
    );
    expect(screen.getByText('Painel aberto')).toBeInTheDocument();
  });

  it('sem sessão, manda entrar e guarda o caminho pretendido', () => {
    const setCurrentPage = vi.fn();
    authState = { user: null, loading: false, sessionError: null };
    render(
      <AuthGuard setCurrentPage={setCurrentPage}>
        <p>Painel</p>
      </AuthGuard>,
    );
    expect(setCurrentPage).toHaveBeenCalledWith('login');
  });

  it('sessão por confirmar NÃO manda entrar: oferece repetir', async () => {
    const setCurrentPage = vi.fn();
    authState = {
      user: null,
      loading: false,
      sessionError: 'O servidor não respondeu em 20 segundos.',
    };

    render(
      <AuthGuard setCurrentPage={setCurrentPage}>
        <p>Painel</p>
      </AuthGuard>,
    );

    expect(setCurrentPage).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/Não foi possível confirmar a sua sessão/);
    expect(screen.getByText(/20 segundos/)).toBeInTheDocument();
    expect(screen.getByText(/A sessão continua guardada/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /tentar novamente/i }));
    expect(retrySession).toHaveBeenCalledTimes(1);
  });

  it('enquanto confirma, mostra o carregamento em vez de um ecrã vazio', () => {
    authState = { user: null, loading: true, sessionError: null };
    render(
      <AuthGuard setCurrentPage={vi.fn()}>
        <p>Painel</p>
      </AuthGuard>,
    );
    expect(screen.getByText(/A confirmar a sua sessão/)).toBeInTheDocument();
  });
});
