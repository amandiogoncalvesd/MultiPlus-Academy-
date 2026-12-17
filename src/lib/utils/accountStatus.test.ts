import { describe, expect, it } from 'vitest';
import { isAccountSuspended } from './accountStatus';

describe('isAccountSuspended', () => {
  it('deixa entrar quem está activo', () => {
    expect(isAccountSuspended('ACTIVE')).toBe(false);
  });

  it('barra quem está suspenso ou inactivo', () => {
    expect(isAccountSuspended('SUSPENDED')).toBe(true);
    expect(isAccountSuspended('INACTIVE')).toBe(true);
  });

  it('estado ausente conta como activo', () => {
    // Contas antigas, anteriores à coluna, não podem ficar trancadas.
    expect(isAccountSuspended(undefined)).toBe(false);
    expect(isAccountSuspended(null)).toBe(false);
    expect(isAccountSuspended('')).toBe(false);
  });
});
