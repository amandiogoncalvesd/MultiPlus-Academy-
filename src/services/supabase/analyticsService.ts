import { supabase } from '../../lib/supabase/client';
import {
  normalizeOverview,
  normalizeUserInsights,
  normalizeUsersActivity,
  type Overview,
  type UserActivityRow,
  type UserInsights,
} from '../../lib/admin/insights';

/**
 * As três leituras da análise de utilização.
 *
 * Todas passam por funções SQL `security definer` que confirmam o papel de
 * administração antes de devolver seja o que for — o browser nunca lê
 * `auth.users` nem a tabela de acontecimentos de outra pessoa.
 */
export const analyticsService = {
  async getOverview(days = 30): Promise<Overview> {
    const { data, error } = await supabase.rpc('admin_activity_overview', { p_days: days });
    if (error) throw error;
    return normalizeOverview(data);
  },

  async getUsersActivity(days = 30): Promise<UserActivityRow[]> {
    const { data, error } = await supabase.rpc('admin_users_activity', { p_days: days });
    if (error) throw error;
    return normalizeUsersActivity(data);
  },

  /** 168 células (7 dias × 24 horas) — o mapa de calor da ficha. */
  async getHourMatrix(
    userId: string,
    days = 30,
  ): Promise<{ weekday: number; hour: number; count: number }[]> {
    const { data, error } = await supabase.rpc('admin_user_hour_matrix', {
      p_user_id: userId,
      p_days: days,
    });
    if (error) throw error;
    const rows = Array.isArray(data) ? data : [];
    return rows.map((row: Record<string, unknown>) => ({
      weekday: Number(row.weekday) || 1,
      hour: Number(row.hour) || 0,
      count: Number(row.events) || 0,
    }));
  },

  async getUserInsights(userId: string, days = 30): Promise<UserInsights> {
    const { data, error } = await supabase.rpc('admin_user_insights', {
      p_user_id: userId,
      p_days: days,
    });
    if (error) throw error;
    return normalizeUserInsights(data);
  },
};
