import { describe, expect, it, vi, beforeEach } from 'vitest';

/**
 * Mudança de palavra-passe.
 *
 * O serviço fala com o Supabase, por isso o cliente é substituído por um
 * duplo. O que se testa é a ordem — verificar antes de gravar — e o que
 * acontece quando a palavra-passe actual está errada.
 */

const getUser = vi.fn();
const signInWithPassword = vi.fn();
const updateUser = vi.fn();
const flagUpdate = vi.fn();

vi.mock('../../lib/supabase/client', () => ({
  supabase: {
    auth: {
      getUser: (...args: unknown[]) => getUser(...args),
      signInWithPassword: (...args: unknown[]) => signInWithPassword(...args),
      updateUser: (...args: unknown[]) => updateUser(...args),
    },
    // Depois de gravar a palavra-passe, a marca `must_change_password` é
    // limpa em `users`. Só precisamos de registar a chamada.
    from: () => ({
      update: (payload: unknown) => {
        flagUpdate(payload);
        return { eq: () => Promise.resolve({ error: null }) };
      },
    }),
  },
}));

const { authService } = await import('./authService');

beforeEach(() => {
  vi.clearAllMocks();
});

describe('authService.changePassword', () => {
  it('recusa quando a palavra-passe actual não confere e não grava nada', async () => {
    getUser.mockResolvedValue({
      data: { user: { id: 'u1', email: 'aluna@exemplo.ao', app_metadata: { providers: ['email'] } } },
      error: null,
    });
    signInWithPassword.mockResolvedValue({ error: new Error('Invalid login credentials') });

    await expect(authService.changePassword('errada', 'novasenha123')).rejects.toThrow(
      /palavra-passe actual não confere/i,
    );

    expect(signInWithPassword).toHaveBeenCalledWith({ email: 'aluna@exemplo.ao', password: 'errada' });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('verifica a actual e só depois grava a nova', async () => {
    getUser.mockResolvedValue({
      data: { user: { id: 'u1', email: 'aluna@exemplo.ao', app_metadata: { providers: ['email'] } } },
      error: null,
    });
    signInWithPassword.mockResolvedValue({ error: null });
    updateUser.mockResolvedValue({ error: null });

    await authService.changePassword('actual123', 'novasenha123');

    expect(signInWithPassword).toHaveBeenCalledTimes(1);
    expect(updateUser).toHaveBeenCalledWith({ password: 'novasenha123' });
    expect(signInWithPassword.mock.invocationCallOrder[0]).toBeLessThan(
      updateUser.mock.invocationCallOrder[0],
    );
    expect(flagUpdate).toHaveBeenCalledWith({ must_change_password: false });
  });

  it('não tenta mudar palavra-passe de conta que entra só por fornecedor externo', async () => {
    getUser.mockResolvedValue({
      data: { user: { id: 'u2', email: 'aluno@exemplo.ao', app_metadata: { providers: ['google'] } } },
      error: null,
    });

    await expect(authService.changePassword('x', 'novasenha123')).rejects.toThrow(/fornecedor externo/i);

    expect(signInWithPassword).not.toHaveBeenCalled();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('sem sessão, pede nova entrada em vez de falhar em silêncio', async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: new Error('sem sessão') });

    await expect(authService.changePassword('a', 'novasenha123')).rejects.toThrow(/sessão expirou/i);
  });
});
