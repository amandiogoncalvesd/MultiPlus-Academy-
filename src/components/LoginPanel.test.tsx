import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPanel from './LoginPanel';

/**
 * O botão de entrar não pode ficar em «A entrar…» para sempre.
 *
 * Sem rede, o aviso é imediato. Se o servidor demorar, a falha aos 20 segundos
 * diz o que se passou — não um botão parado durante dez minutos.
 */

const signIn = vi.fn();
const setCurrentPage = vi.fn();

vi.mock('./auth/AuthProvider', () => ({
  useAuth: () => ({
    signIn,
    signUp: vi.fn(),
    resetPassword: vi.fn(),
    signInWithProvider: vi.fn(),
  }),
}));

function setOnline(value: boolean) {
  Object.defineProperty(navigator, 'onLine', { value, configurable: true });
}

afterEach(() => {
  setOnline(true);
  signIn.mockReset();
  setCurrentPage.mockReset();
});

async function preencher() {
  await userEvent.type(screen.getByLabelText('E-mail'), 'aluno@exemplo.ao');
  await userEvent.type(screen.getByLabelText('Palavra-passe'), 'segredo123');
}

describe('LoginPanel', () => {
  it('sem rede, avisa antes de tentar autenticar', async () => {
    render(<LoginPanel setCurrentPage={setCurrentPage} />);
    setOnline(false);

    await preencher();
    await userEvent.click(screen.getByRole('button', { name: /^Entrar/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Sem ligação à internet/);
    expect(signIn).not.toHaveBeenCalled();
  });

  it('demora do servidor tem mensagem própria e botão de repetir', async () => {
    signIn.mockRejectedValue(
      new Error('timeout: o servidor não respondeu em 20 segundos. A ligação pode estar muito lenta.'),
    );

    render(<LoginPanel setCurrentPage={setCurrentPage} />);
    await preencher();
    await userEvent.click(screen.getByRole('button', { name: /^Entrar/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/20 segundos/);
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument();
    expect(setCurrentPage).not.toHaveBeenCalled();
  });

  it('credenciais erradas não prometem que repetir resolve', async () => {
    signIn.mockRejectedValue(new Error('Invalid login credentials'));

    render(<LoginPanel setCurrentPage={setCurrentPage} />);
    await preencher();
    await userEvent.click(screen.getByRole('button', { name: /^Entrar/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/incorretos/);
    expect(screen.queryByRole('button', { name: /tentar novamente/i })).not.toBeInTheDocument();
  });

  it('campos vazios são resolvidos no formulário, sem pedido ao servidor', async () => {
    render(<LoginPanel setCurrentPage={setCurrentPage} />);
    await userEvent.click(screen.getByRole('button', { name: /^Entrar/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Indique o e-mail e a palavra-passe/);
    expect(signIn).not.toHaveBeenCalled();
  });
});
