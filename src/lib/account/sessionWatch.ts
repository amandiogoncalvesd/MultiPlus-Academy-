/**
 * Vigia da conta com a sessão aberta.
 *
 * O Supabase Auth não sabe o que é uma conta suspensa: o token continua válido
 * até expirar. Quem recusa é o guarda da base (`account_active_guard`), que corta
 * a linha em todas as tabelas — ou seja, a conta suspensa passa a receber zero
 * linhas em vez de um erro. É essa a diferença que aqui se lê.
 *
 * A conta pode ser suspensa a meio da sessão (é o que a secretaria faz quando há
 * um problema), por isso não chega verificar na entrada e no arranque: enquanto
 * houver sessão, pergunta-se de vez em quando.
 */

import { isAccountSuspended } from '../utils/accountStatus';

export type AccountProbe = 'active' | 'revoked' | 'unknown';

/** De quanto em quanto tempo se pergunta à base se a conta ainda está aberta. */
export const ACCOUNT_WATCH_INTERVAL_MS = 60_000;

/**
 * Lê a resposta a uma sonda `select status from users where id = eu`.
 *
 * - erro → `unknown`: rede em baixo ou permissão momentânea não provam nada, e
 *   uma sessão boa não se fecha por causa de um soluço.
 * - sem linha → `revoked`: o guarda da conta escondeu a própria linha.
 * - linha com estado diferente de `ACTIVE` → `revoked`.
 */
export function readAccountProbe(result: {
  data?: { status?: string | null } | null;
  error?: unknown;
}): AccountProbe {
  if (result.error) return 'unknown';
  if (!result.data) return 'revoked';
  return isAccountSuspended(result.data.status) ? 'revoked' : 'active';
}
