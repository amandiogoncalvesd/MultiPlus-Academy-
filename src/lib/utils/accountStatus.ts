/**
 * Estado da conta.
 *
 * O Supabase Auth não tem contas suspensas: uma credencial válida é uma
 * credencial válida. O estado vive em `public.users.status` e é a aplicação
 * que o respeita — na entrada e na restauração de sessão. Sem isto, suspender
 * uma conta não fechava nada.
 */

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

/** Texto único: a mesma frase na entrada e na sessão restaurada. */
export const SUSPENDED_ACCOUNT_MESSAGE = 'Esta conta está suspensa. Fale com a secretaria.';

/**
 * Só `ACTIVE` entra. Estado ausente conta como activo — contas antigas, ou
 * linhas criadas pelo trigger antes de esta coluna existir, não podem ficar
 * trancadas por omissão.
 */
export function isAccountSuspended(status?: string | null): boolean {
  if (!status) return false;
  return status !== 'ACTIVE';
}
