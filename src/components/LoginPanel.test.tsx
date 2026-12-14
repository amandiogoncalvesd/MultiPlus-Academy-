import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import LoginPanel from './LoginPanel';

const signIn = vi.fn();
const signUp = vi.fn();
const resetPassword = vi.fn();
const signInWithProvider = vi.fn();

vi.mock('./auth/AuthProvider', () => ({
  useAuth: () => ({ signIn, signUp, resetPassword, signInWithProvider }),
}));

vi.mock('./auth/AuthGuard', () => ({
  consumeReturnTo: () => null,
}));

vi.mock('../services/supabase/applicationService', () => ({
  ACADEMY_EMAIL: 'secretaria@multiplus.ao',
}));

const noop = () => undefined;

describe('LoginPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('abre no modo de entrada, com os três caminhos visíveis', () => {
    render(<LoginPanel setCurrentPage={noop} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/entrar na plataforma/i);
    expect(screen.getByLabelText(/^e-mail/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^palavra-passe/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^entrar$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /google/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /apple/i })).toBeInTheDocument();
  });

  it('valida antes de contactar o servidor', async () => {
    const user = userEvent.setup();
    render(<LoginPanel setCurrentPage={noop} />);

    await user.click(screen.getByRole('button', { name: /^entrar$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/indique o e-mail e a palavra-passe/i);
    expect(signIn).not.toHaveBeenCalled();
  });

  it('revela e esconde a palavra-passe', async () => {
    const user = userEvent.setup();
    render(<LoginPanel setCurrentPage={noop} />);

    const field = screen.getByLabelText(/^palavra-passe/i);
    expect(field).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /mostrar palavra-passe/i }));
    expect(field).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /esconder palavra-passe/i }));
    expect(field).toHaveAttribute('type', 'password');
  });

  it('entra e encaminha para o painel do aluno', async () => {
    signIn.mockResolvedValue({ role: 'ALUNO' });
    const setCurrentPage = vi.fn();
    const user = userEvent.setup();

    render(<LoginPanel setCurrentPage={setCurrentPage} />);

    await user.type(screen.getByLabelText(/^e-mail/i), 'aluno@multiplus.ao');
    await user.type(screen.getByLabelText(/^palavra-passe/i), 'segredo123');
    await user.click(screen.getByRole('button', { name: /^entrar$/i }));

    expect(signIn).toHaveBeenCalledWith('aluno@multiplus.ao', 'segredo123');
    expect(setCurrentPage).toHaveBeenCalledWith('student-dashboard');
  });

  it('traduz credenciais erradas numa mensagem útil', async () => {
    signIn.mockRejectedValue(new Error('Invalid login credentials'));
    const user = userEvent.setup();

    render(<LoginPanel setCurrentPage={noop} />);
    await user.type(screen.getByLabelText(/^e-mail/i), 'aluno@multiplus.ao');
    await user.type(screen.getByLabelText(/^palavra-passe/i), 'errada');
    await user.click(screen.getByRole('button', { name: /^entrar$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/e-mail ou palavra-passe incorretos/i);
  });

  it('o botão Google inicia a entrada pelo fornecedor', async () => {
    signInWithProvider.mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(<LoginPanel setCurrentPage={noop} />);
    await user.click(screen.getByRole('button', { name: /google/i }));

    expect(signInWithProvider).toHaveBeenCalledWith('google');
  });

  it('explica quando o fornecedor não está activo', async () => {
    signInWithProvider.mockRejectedValue(new Error('Provider is not enabled'));
    const user = userEvent.setup();

    render(<LoginPanel setCurrentPage={noop} />);
    await user.click(screen.getByRole('button', { name: /apple/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/ainda não está disponível/i);
  });

  it('passa ao modo de recuperação e volta', async () => {
    const user = userEvent.setup();
    render(<LoginPanel setCurrentPage={noop} />);

    await user.click(screen.getByRole('button', { name: /esqueci-me da palavra-passe/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/recuperar acesso/i);
    // Sem palavra-passe neste modo, e sem fornecedores.
    expect(screen.queryByLabelText(/^palavra-passe/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /google/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /voltar a entrar/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/entrar na plataforma/i);
  });

  it('pede o nome no registo', async () => {
    const user = userEvent.setup();
    render(<LoginPanel setCurrentPage={noop} />);

    await user.click(screen.getByRole('button', { name: /criar conta de estudante/i }));

    expect(screen.getByLabelText(/^nome$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/sobrenome/i)).toBeInTheDocument();
    expect(screen.getByText(/pelo menos 8 caracteres/i)).toBeInTheDocument();
  });
});
