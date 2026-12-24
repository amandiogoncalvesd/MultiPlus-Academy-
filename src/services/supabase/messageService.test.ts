import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * A lista de contactos vem decidida do servidor.
 *
 * O serviço não recalcula a regra no browser: chama `messaging_contacts()` e
 * mapeia as linhas. Aqui prova-se que chama a função certa, que traduz os campos
 * e — igualmente importante — que uma falha não é engolida em silêncio.
 */

const rpc = vi.fn();
const from = vi.fn();

vi.mock('../../lib/supabase/client', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpc(...args),
    from: (...args: unknown[]) => from(...args),
  },
}));

const { messageService } = await import('./messageService');

const ADMIN = '69fe5e3b-b8b5-4ed5-83a6-121b7e28384a';

beforeEach(() => {
  rpc.mockReset();
  from.mockReset();
});

describe('getAllowedContacts', () => {
  it('pede a lista a messaging_contacts()', async () => {
    rpc.mockResolvedValue({ data: [], error: null });

    await messageService.getAllowedContacts(ADMIN);

    expect(rpc).toHaveBeenCalledWith('messaging_contacts');
  });

  it('traz as turmas em comum para o ecrã poder explicar a lista', async () => {
    rpc.mockResolvedValue({
      data: [
        {
          id: 'aluno-1',
          email: 'ana@exemplo.ao',
          nome_completo: 'Ana',
          role: 'ALUNO',
          foto_perfil: null,
          shared_groups: ['Direito Corporativo — Turma A'],
        },
        {
          id: 'prof-1',
          email: 'esmeralda@exemplo.ao',
          nome_completo: 'Esmeralda',
          role: 'PROFESSOR',
          foto_perfil: 'https://exemplo.ao/e.png',
          shared_groups: [],
        },
      ],
      error: null,
    });

    const contactos = await messageService.getAllowedContacts(ADMIN);

    expect(contactos).toHaveLength(2);
    expect(contactos[0]).toEqual({
      id: 'aluno-1',
      email: 'ana@exemplo.ao',
      nome_completo: 'Ana',
      role: 'ALUNO',
      foto_perfil: null,
      turmas: ['Direito Corporativo — Turma A'],
    });
    // Um professor contactado pela administração não partilha turma nenhuma.
    expect(contactos[1].turmas).toEqual([]);
  });

  it('não inventa turmas quando a função não devolve o campo', async () => {
    rpc.mockResolvedValue({
      data: [{ id: 'x', email: 'x@x.ao', nome_completo: 'X', role: 'ALUNO', foto_perfil: null }],
      error: null,
    });

    const [contacto] = await messageService.getAllowedContacts(ADMIN);
    expect(contacto.turmas).toEqual([]);
  });

  it('recusa identificadores que não são UUID antes de falar com a base', async () => {
    await expect(messageService.getAllowedContacts('ana')).rejects.toThrow(/ID inválido/);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('propaga o erro em vez de devolver uma lista vazia', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'permission denied' } });

    await expect(messageService.getAllowedContacts(ADMIN)).rejects.toMatchObject({
      message: 'permission denied',
    });
  });
});
