import { supabase } from '../../lib/supabase/client';

export interface SupabaseAuthUser {
  id: string;
  email: string;
  nome_completo: string;
  role: 'ADMIN' | 'PROFESSOR' | 'ALUNO';
  telefone?: string;
  foto_perfil?: string;
  /**
   * Estado da conta em `public.users`. A autenticação do Supabase não sabe
   * disto: uma conta suspensa continua a ter credenciais válidas. Quem decide
   * se entra é a aplicação, e essa decisão precisa deste campo.
   */
  status?: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  status_text?: string;
  /** Ainda usa a palavra-passe padrão entregue pela secretaria. */
  must_change_password?: boolean;
}

export const authService = {
  /**
   * Muda a palavra-passe pelo método clássico: actual, nova, confirmação.
   *
   * O Supabase não tem um "verificar palavra-passe actual" — a única forma
   * honesta de saber se a actual está certa é voltar a autenticar com ela. Se
   * `signInWithPassword` falhar, falhou por isso mesmo. O efeito secundário é
   * bom: a sessão fica renovada no instante em que a palavra-passe muda.
   *
   * A confirmação da nova é feita no formulário; aqui só se guarda.
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user?.email) {
      throw new Error('A sessão expirou. Volte a entrar e tente outra vez.');
    }

    // Quem entra por Google/Apple não tem palavra-passe nesta conta.
    const providers = user.app_metadata?.providers as string[] | undefined;
    if (Array.isArray(providers) && providers.length > 0 && !providers.includes('email')) {
      throw new Error('Esta conta entra por um fornecedor externo e não tem palavra-passe para mudar.');
    }

    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

    if (verifyError) {
      throw new Error('A palavra-passe actual não confere.');
    }

    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });

    if (updateError) {
      throw new Error(updateError.message || 'Não foi possível guardar a nova palavra-passe.');
    }

    // A conta deixa de estar na palavra-passe padrão. Se esta actualização
    // falhar, a palavra-passe já mudou — o erro não pode esconder isso.
    const { error: flagError } = await supabase
      .from('users')
      .update({ must_change_password: false })
      .eq('id', user.id);

    if (flagError) {
      console.warn('Palavra-passe mudada, mas a marca de troca não foi limpa:', flagError.message);
    }
  },

  /**
   * Performs authentication using Supabase Auth
   */
  async login(email: string, password: string): Promise<{ user: SupabaseAuthUser | null; session: any }> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Supabase signInWithPassword error:', error);
      throw error;
    }

    if (data?.user) {
      // Fetch detailed profile mapping from public.users
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (!userError && userData) {
        return {
          user: {
            id: userData.id,
            email: userData.email,
            nome_completo: userData.nome_completo || '',
            role: userData.role as 'ADMIN' | 'PROFESSOR' | 'ALUNO',
            telefone: userData.telefone,
            foto_perfil: userData.foto_perfil,
            status: (userData.status as SupabaseAuthUser['status']) ?? 'ACTIVE',
            status_text: userData.status_text ?? undefined,
            must_change_password: userData.must_change_password ?? false
          },
          session: data.session
        };
      }

      // SECURITY: Never trust user_metadata.role — always default to ALUNO
      // If public.users is not populated yet, the trigger hasn't fired.
      // Default to ALUNO; role will be corrected on next sync when the row exists.
      console.warn('public.users row not found for user', data.user.id, '- defaulting to ALUNO');
      return {
        user: {
          id: data.user.id,
          email: data.user.email || '',
          nome_completo: data.user.user_metadata?.nome_completo || '',
          role: 'ALUNO' as const,
        },
        session: data.session
      };
    }
    
    throw new Error('Usuário não encontrado após autenticação.');
  },

  /**
   * Registers a new user with Supabase Auth
   */
  async register(email: string, password: string, nomeCompleto: string): Promise<any> {
    // Public registration is intentionally roleless. The database trigger creates ALUNO.
    // Professor and administrator accounts are provisioned by an authorized admin flow only.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nome_completo: nomeCompleto
        }
      }
    });

    if (error) {
      console.error('Supabase signUp error:', error);
      throw error;
    }
    return data;
  },

  /**
   * Terminate active user session
   */
  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Error logging out from Supabase Auth:', error);
      throw error;
    }
  },

  /**
   * Recover current Session descriptors
   */
  async getCurrentUser(): Promise<SupabaseAuthUser | null> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        return null;
      }

      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (!userError && userData) {
        return {
          id: userData.id,
          email: userData.email,
          nome_completo: userData.nome_completo,
          role: userData.role as 'ADMIN' | 'PROFESSOR' | 'ALUNO',
          telefone: userData.telefone,
          foto_perfil: userData.foto_perfil
        };
      }

      // SECURITY: Never trust user_metadata.role — always default to ALUNO
      console.warn('public.users row not found for user', user.id, '- defaulting to ALUNO');
      return {
        id: user.id,
        email: user.email || '',
        nome_completo: user.user_metadata?.nome_completo || '',
        role: 'ALUNO' as const,
      };
    } catch (err) {
      console.error('getCurrentUser error:', err);
      return null;
    }
  },

  /**
   * Request password recovery mail
   */
  async recoverPassword(email: string): Promise<any> {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      console.error('Supabase resetPasswordForEmail error:', error);
      throw error;
    }
    return data;
  },

  /**
   * Inicia sessão com um fornecedor externo (Google, Apple).
   *
   * Redirecciona a página inteira: o Supabase trata do consentimento e devolve
   * ao endereço indicado. Quem chama não deve esperar continuar na mesma vista.
   */
  async signInWithProvider(provider: 'google' | 'apple', redirectTo?: string): Promise<void> {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: redirectTo ?? `${window.location.origin}/` },
    });

    if (error) {
      // O Supabase devolve o erro antes de sair da página quando o fornecedor
      // não está activo no painel.
      console.error('Supabase signInWithOAuth error:', error);
      throw error;
    }
  },
};

