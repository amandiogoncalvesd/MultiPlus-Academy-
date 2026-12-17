import { User, UserRole } from '../../types';

/** Forma da linha de `users` como o PostgREST a devolve. */
export interface SupabaseUserRow {
  id: string;
  email: string;
  nome_completo?: string;
  role?: string;
  foto_perfil?: string;
  telefone?: string;
  status?: string;
  status_text?: string;
  must_change_password?: boolean;
  streak?: number;
  longestStreak?: number;
  totalHoursLearned?: number;
}

/**
 * Converte uma linha da tabela `users` do Supabase
 * no tipo `User` utilizado pelo frontend.
 */
export function mapSupabaseUserToAppUser(row: SupabaseUserRow, defaults?: Partial<User>): User {
  const nameParts = (row.nome_completo || '').trim().split(/\s+/);
  const mappedRole: UserRole =
    row.role === 'ADMIN' ? 'ADMIN' : row.role === 'PROFESSOR' ? 'PROFESSOR' : 'ALUNO';

  return {
    id: row.id,
    email: row.email || '',
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    role: mappedRole,
    avatarUrl: row.foto_perfil || undefined,
    phone: row.telefone || '',
    status: (row.status as User['status']) || 'ACTIVE',
    statusText: row.status_text ?? undefined,
    mustChangePassword: row.must_change_password ?? false,
    streak: row.streak ?? defaults?.streak ?? 0,
    longestStreak: row.longestStreak ?? defaults?.longestStreak ?? 0,
    totalHoursLearned: row.totalHoursLearned ?? defaults?.totalHoursLearned ?? 0,
  };
}
