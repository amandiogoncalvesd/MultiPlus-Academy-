import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase/client';
import { authService } from '../../services/supabase/authService';
import { userService, SupabaseUserProfile } from '../../services/supabase/userService';
import { User, UserRole } from '../../types';
import { mapSupabaseUserToAppUser } from '../../lib/utils/userMapper';
import { isAccountSuspended, SUSPENDED_ACCOUNT_MESSAGE } from '../../lib/utils/accountStatus';
import { ACCOUNT_WATCH_INTERVAL_MS, readAccountProbe } from '../../lib/account/sessionWatch';
import { toast } from '../ui/Toast';
import { describeAuthFailure } from '../../lib/utils/authFailure';
import { activityTracker } from '../../lib/activity/tracker';

interface AuthContextType {
  user: User | null;
  session: any;
  profile: SupabaseUserProfile | null;
  role: 'ALUNO' | 'PROFESSOR' | 'ADMIN' | null;
  loading: boolean;
  /** A sessão existe mas o perfil não chegou (rede/RLS). O ecrã oferece repetir. */
  sessionError: string | null;
  retrySession: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (email: string, password: string, name: string) => Promise<any>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<any>;
  signInWithProvider: (provider: 'google' | 'apple') => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateUser: (updates: Partial<User> | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children, onPageRedirect }: { children: React.ReactNode, onPageRedirect?: (page: any) => void }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [session, setSession] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<SupabaseUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Map local UserRole to Supabase role
  const mapLocalRole = (localRole: UserRole): 'ADMIN' | 'PROFESSOR' | 'ALUNO' => {
    if (localRole === 'ADMIN') return 'ADMIN';
    if (localRole === 'PROFESSOR') return 'PROFESSOR';
    return 'ALUNO';
  };

  const updateUser = (updates: Partial<User> | null) => {
    setCurrentUser(prev => updates === null ? null : (prev ? { ...prev, ...updates } : prev));
  };

  // Calcular métricas reais de progresso do aluno
  const calculateUserMetrics = async (userId: string): Promise<{
    streak: number;
    longestStreak: number;
    totalHoursLearned: number;
  }> => {
    try {
      // Buscar progresso das aulas completadas
      const { data: progressData } = await supabase
        .from('lesson_progress')
        .select('created_at, video_progress_seconds')
        .eq('student_id', userId)
        .eq('completed', true);

      if (!progressData || progressData.length === 0) {
        return { streak: 0, longestStreak: 0, totalHoursLearned: 0 };
      }

      // Calcular total de horas assistidas (a partir de video_progress_seconds)
      const totalSeconds = progressData.reduce((acc: number, p: any) => acc + (p.video_progress_seconds || 0), 0);
      const totalHoursLearned = Math.round(totalSeconds / 3600);

      // Calcular streak (dias consecutivos de atividade)
      const uniqueDays = [...new Set(
        progressData.map((p: any) => new Date(p.created_at).toISOString().split('T')[0])
      )].sort().reverse();

      let longestStreak = 0;
      let currentStreak = 0;
      const today = new Date().toISOString().split('T')[0];
      
      const sortedDays = [...uniqueDays].sort();
      for (let i = 0; i < sortedDays.length; i++) {
        if (i === 0) {
          currentStreak = 1;
        } else {
          const prev = new Date(sortedDays[i - 1]);
          const curr = new Date(sortedDays[i]);
          const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
          currentStreak = diffDays === 1 ? currentStreak + 1 : 1;
        }
        longestStreak = Math.max(longestStreak, currentStreak);
      }

      // Verificar se o streak atual está ativo (último dia é hoje ou ontem)
      const lastDay = sortedDays[sortedDays.length - 1];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const streak = (lastDay === today || lastDay === yesterday) ? currentStreak : 0;

      return { streak, longestStreak, totalHoursLearned };
    } catch (err) {
      console.warn('Erro ao calcular métricas do utilizador:', err);
      return { streak: 0, longestStreak: 0, totalHoursLearned: 0 };
    }
  };

  const syncAuthSession = async () => {
    setSessionError(null);
    try {
      const { data: { session: sbSession } } = await supabase.auth.getSession();
      setSession(sbSession);
      
      if (sbSession?.user) {
        // Fetch custom user profile info.
        // Um erro aqui (rede, RLS, tempo esgotado) NÃO é «não há perfil»: antes
        // caía-se no ramo de recurso e a pessoa entrava como ALUNO, mesmo sendo
        // professora. Agora o erro sobe e o ecrã oferece repetir.
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('id', sbSession.user.id)
          .maybeSingle();

        if (userError) throw userError;

        if (userData) {
          // A conta foi suspensa depois de a sessão ter sido guardada. O token
          // continua válido para o Supabase; quem tem de recusar é a app.
          if (isAccountSuspended(userData.status)) {
            await authService.logout().catch(() => undefined);
            setCurrentUser(null);
            setUserProfile(null);
            setSession(null);
            return;
          }

          const localUser = mapSupabaseUserToAppUser(userData);
          setCurrentUser(localUser);

          // A partir daqui, tudo o que a pessoa fizer fica registado para a
          // administração — uma entrada por sessão de browser, páginas e aulas.
          activityTracker.startSession(userData.id);
          
          // Calcular métricas reais de forma assíncrona
          calculateUserMetrics(userData.id).then(metrics => {
            setCurrentUser(prev => prev ? { ...prev, ...metrics } : prev);
          });

          // Load extra profile
          const profileData = await userService.getUserProfile(userData.id);
          setUserProfile(profileData);
        } else {
          // SECURITY: Never trust user_metadata.role — always default to ALUNO
          // The public.users row may not exist yet if the trigger hasn't fired.
          // On next sync, the correct role will be read from public.users.
          const uMeta = sbSession.user.user_metadata;
          const fallbackUser = {
            id: sbSession.user.id,
            email: sbSession.user.email || '',
            nome_completo: uMeta?.nome_completo || `${uMeta?.firstName || ''} ${uMeta?.lastName || ''}`.trim(),
            role: 'ALUNO',
            foto_perfil: uMeta?.foto_perfil || null,
            telefone: uMeta?.telefone || '',
            status: 'ACTIVE'
          };
          const localUser = mapSupabaseUserToAppUser(fallbackUser);
          setCurrentUser(localUser);
          activityTracker.startSession(sbSession.user.id);

          calculateUserMetrics(sbSession.user.id).then(metrics => {
            setCurrentUser(prev => prev ? { ...prev, ...metrics } : prev);
          });
        }
      } else {
        // No active Supabase session
        setCurrentUser(null);
        setUserProfile(null);
      }
    } catch (e) {
      console.warn('Failed to sync auth session:', e);
      const failure = describeAuthFailure(e);
      // Sessão de facto expirada: limpa. Qualquer outra falha (rede, tempo
      // esgotado) mantém a sessão e mostra um aviso com «tentar novamente».
      if (failure.kind === 'session') {
        setCurrentUser(null);
        setUserProfile(null);
      } else {
        setSessionError(failure.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    syncAuthSession();

    // Listen to Auth State Changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, sbSession) => {
      setSession(sbSession);
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        await syncAuthSession();
      } else if (event === 'SIGNED_OUT') {
        setCurrentUser(null);
        setUserProfile(null);
        setSession(null);
        // Fecha a sessão de actividade: a última coisa registada é a saída.
        void activityTracker.endSession();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Vigia da conta com a sessão aberta.
  //
  // O token de uma conta suspensa continua válido para o Supabase; o guarda da
  // base é que deixa de devolver linhas. Uma vez por minuto — e sempre que a
  // janela volta ao primeiro plano — pergunta-se pelo próprio estado, e se a
  // resposta for «fechada» sai-se com a razão à vista, em vez de deixar um ecrã
  // vazio até ao próximo arranque.
  const watchedUserId = currentUser?.id ?? null;

  useEffect(() => {
    if (!watchedUserId) return;
    let stopped = false;

    const probe = async () => {
      const { data, error } = await supabase
        .from('users')
        .select('status')
        .eq('id', watchedUserId)
        .maybeSingle();
      if (stopped) return;
      if (readAccountProbe({ data, error }) !== 'revoked') return;

      stopped = true;
      toast.error(SUSPENDED_ACCOUNT_MESSAGE);
      await authService.logout().catch(() => undefined);
      setCurrentUser(null);
      setUserProfile(null);
      setSession(null);
    };

    const timer = window.setInterval(() => {
      void probe();
    }, ACCOUNT_WATCH_INTERVAL_MS);
    const onFocus = () => {
      void probe();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [watchedUserId]);

  const signIn = async (email: string, password: string): Promise<User> => {
    setLoading(true);
    try {
      const result = await authService.login(email, password);
      if (!result || !result.user) {
        throw new Error('Falha na autenticação.');
      }
      
      if (isAccountSuspended(result.user.status)) {
        // Credenciais certas, conta fechada. Sair já, para não ficar um token
        // de uma conta suspensa a circular.
        await authService.logout().catch(() => undefined);
        throw new Error(SUSPENDED_ACCOUNT_MESSAGE);
      }

      const mappedUser = mapSupabaseUserToAppUser(result.user);
      setCurrentUser(mappedUser);

      calculateUserMetrics(result.user.id).then(metrics => {
        setCurrentUser(prev => prev ? { ...prev, ...metrics } : prev);
      });
      // O perfil detalhado é complementar: se falhar, a entrada já está feita.
      try {
        const prof = await userService.getUserProfile(result.user.id);
        setUserProfile(prof);
      } catch (profileError) {
        console.warn('Perfil detalhado indisponível depois da entrada:', profileError);
      }
      return mappedUser;
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, name: string): Promise<any> => {
    setLoading(true);
    try {
      return await authService.register(email, password, name);
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    setLoading(true);
    try {
      try {
        await authService.logout();
      } catch (e) {
        console.warn('Supabase logout error, proceeding with local logout:', e);
      }
      // Limpar canais de typing ao fazer logout
      const { presenceService } = await import('../../services/supabase/presenceService');
      presenceService.cleanupTypingChannels();
      
      setCurrentUser(null);
      setUserProfile(null);
      setSession(null);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Entrada por fornecedor externo. Não devolve utilizador: a página sai para o
   * fornecedor e só volta pelo redireccionamento do Supabase.
   */
  const signInWithProvider = async (provider: 'google' | 'apple'): Promise<void> => {
    await authService.signInWithProvider(provider);
  };

  const resetPassword = async (email: string) => {
    return await authService.recoverPassword(email);
  };

  const refreshProfile = async () => {
    if (currentUser) {
      try {
        const prof = await userService.getUserProfile(currentUser.id);
        setUserProfile(prof);

        // Também recarregar dados do utilizador a partir da tabela users
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('id', currentUser.id)
          .single();

        if (userData) {
          const metrics = await calculateUserMetrics(userData.id);
          setCurrentUser(prev => prev ? {
            ...prev,
            firstName: userData.nome_completo?.split(' ')[0] || prev.firstName,
            lastName: userData.nome_completo?.split(' ').slice(1).join(' ') || prev.lastName,
            avatarUrl: userData.foto_perfil || prev.avatarUrl,
            phone: userData.telefone || prev.phone,
            ...metrics,
          } : prev);
        }
      } catch (err) {
        console.warn('Erro ao atualizar perfil:', err);
      }
    }
  };

  // Convert current user role back to Supabase naming
  const mappedRole = currentUser ? mapLocalRole(currentUser.role) : null;

  return (
    <AuthContext.Provider
      value={{
        user: currentUser,
        session,
        profile: userProfile,
        role: mappedRole,
        loading,
        sessionError,
        retrySession: syncAuthSession,
        signIn,
        signUp,
        signOut,
        resetPassword,
        signInWithProvider,
        refreshProfile,
        updateUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
