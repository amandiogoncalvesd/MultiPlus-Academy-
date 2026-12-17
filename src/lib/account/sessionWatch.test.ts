import { describe, expect, it } from 'vitest';
import { readAccountProbe } from './sessionWatch';

describe('readAccountProbe', () => {
  it('conta aberta continua aberta', () => {
    expect(readAccountProbe({ data: { status: 'ACTIVE' }, error: null })).toBe('active');
  });

  it('estado suspenso fecha a sessão', () => {
    expect(readAccountProbe({ data: { status: 'SUSPENDED' }, error: null })).toBe('revoked');
    expect(readAccountProbe({ data: { status: 'INACTIVE' }, error: null })).toBe('revoked');
  });

  it('sem linha é o guarda a cortar — fecha', () => {
    // Com a conta suspensa o guarda restritivo não dá erro: dá zero linhas.
    expect(readAccountProbe({ data: null, error: null })).toBe('revoked');
  });

  it('erro de rede não fecha nada', () => {
    expect(readAccountProbe({ data: null, error: { message: 'Failed to fetch' } })).toBe('unknown');
  });

  it('estado ausente não tranca contas antigas', () => {
    expect(readAccountProbe({ data: { status: null }, error: null })).toBe('active');
  });
});
