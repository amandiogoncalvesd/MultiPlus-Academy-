import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Erros de edge function.
 *
 * O cliente do Supabase responde sempre «Edge Function returned a non-2xx
 * status code» e guarda o corpo real em `error.context`. O que se testa aqui é
 * que a mensagem escrita pela função chega ao utilizador.
 */

const invoke = vi.fn();

vi.mock('./client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

const { invokeFunction } = await import('./invoke');

/** Resposta mínima, ao estilo do `Response` que o cliente devolve em `context`. */
function response(body: unknown, { jsonThrows = false } = {}) {
  return {
    clone: () => response(body, { jsonThrows }),
    json: async () => {
      if (jsonThrows) throw new SyntaxError('corpo não é JSON');
      return body;
    },
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('invokeFunction', () => {
  it('devolve os dados quando a função responde 200', async () => {
    invoke.mockResolvedValue({ data: { data: { user: { id: 'u1' } } }, error: null });

    const result = await invokeFunction<{ data: { user: { id: string } } }>('admin-users', {
      body: { action: 'create' },
    });

    expect(result.error).toBeNull();
    expect(result.data?.data.user.id).toBe('u1');
    expect(invoke).toHaveBeenCalledWith('admin-users', { body: { action: 'create' } });
  });

  it('mostra o erro que a função escreveu no corpo', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: {
        message: 'Edge Function returned a non-2xx status code',
        context: response({ error: 'Já existe uma conta com este email.' }),
      },
    });

    const result = await invokeFunction('admin-users', { body: { action: 'create' } });

    expect(result.data).toBeNull();
    expect(result.error?.message).toBe('Já existe uma conta com este email.');
  });

  it('aceita `message` e `msg` além de `error`', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: { message: 'genérico', context: response({ msg: 'Sessão inválida.' }) },
    });

    expect((await invokeFunction('admin-users')).error?.message).toBe('Sessão inválida.');
  });

  it('cai para a mensagem do cliente quando o corpo não é JSON nem texto útil', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: {
        message: 'Edge Function returned a non-2xx status code',
        context: response('<html>502 Bad Gateway</html>', { jsonThrows: true }),
      },
    });

    expect((await invokeFunction('admin-users')).error?.message).toBe(
      'Edge Function returned a non-2xx status code',
    );
  });

  it('usa o corpo em texto simples quando a função responde sem JSON', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: { message: 'genérico', context: response('Serviço indisponível', { jsonThrows: true }) },
    });

    expect((await invokeFunction('admin-users')).error?.message).toBe('Serviço indisponível');
  });

  it('não rebenta quando o erro não traz contexto nenhum', async () => {
    invoke.mockResolvedValue({ data: null, error: new Error('Failed to send a request') });

    expect((await invokeFunction('admin-users')).error?.message).toBe('Failed to send a request');
  });

  it('trata como falha um `{ error }` dentro de uma resposta 200', async () => {
    invoke.mockResolvedValue({ data: { error: 'Acção inválida.' }, error: null });

    const result = await invokeFunction('admin-users');

    expect(result.data).toBeNull();
    expect(result.error?.message).toBe('Acção inválida.');
  });

  it('não confunde um `message` legítimo dos dados com falha', async () => {
    invoke.mockResolvedValue({ data: { message: 'Conta criada', data: { id: 'u2' } }, error: null });

    const result = await invokeFunction<{ message: string }>('admin-users');

    expect(result.error).toBeNull();
    expect(result.data?.message).toBe('Conta criada');
  });
});
