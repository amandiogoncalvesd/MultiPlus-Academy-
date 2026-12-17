/**
 * Que painel abre «A minha conta».
 *
 * A conta é uma só para os três papéis, mas o painel à volta não: a aluno vai
 * para o painel do aluno, a professor para o do professor, a administração para
 * o da administração. A regra fica aqui, escrita e testada, em vez de três
 * condições espalhadas.
 *
 * Sem papel (sessão a carregar, ou conta sem linha em `users`) abre o do aluno:
 * é o caso mais comum e o painel do aluno é o mais permissivo dos três.
 */
export type AccountPortal = 'admin' | 'instructor' | 'student';

export function portalForAccount(role?: string | null): AccountPortal {
  if (role === 'ADMIN') return 'admin';
  if (role === 'PROFESSOR') return 'instructor';
  return 'student';
}
