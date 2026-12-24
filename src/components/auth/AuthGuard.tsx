import React, { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { PageId } from '../../types';
import LoadingSpinner from '../ui/LoadingSpinner';
import { AlertTriangle, RefreshCw } from 'lucide-react';

const RETURN_KEY = 'multiplus:return-to';

interface AuthGuardProps {
  children: React.ReactNode;
  setCurrentPage: (page: PageId) => void;
  fallbackPage?: PageId;
}

/** Guarda o caminho pretendido para retomar depois da autenticação. */
export function rememberReturnTo(path: string) {
  try {
    sessionStorage.setItem(RETURN_KEY, path);
  } catch {
    /* modo privado — sem problema */
  }
}

export function consumeReturnTo(): string | null {
  try {
    const value = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    return value;
  } catch {
    return null;
  }
}

export default function AuthGuard({ children, setCurrentPage, fallbackPage = 'login' }: AuthGuardProps) {
  const { user, loading, sessionError, retrySession } = useAuth();
  const [retrying, setRetrying] = useState(false);

  // Só se manda para o login quem de facto não tem sessão. Uma falha de rede a
  // ler o perfil não é «saiu»: antes disto, recarregar a página com a ligação
  // instável atirava a pessoa para o formulário de entrada.
  useEffect(() => {
    if (!loading && !user && !sessionError) {
      rememberReturnTo(window.location.pathname + window.location.search);
      setCurrentPage(fallbackPage);
    }
  }, [user, loading, sessionError, setCurrentPage, fallbackPage]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner text="A confirmar a sua sessão…" />
      </div>
    );
  }

  if (!user && sessionError) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-danger-700/25 bg-danger-soft p-6 text-center"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-danger-700/10 text-danger-700">
            <AlertTriangle size={24} aria-hidden="true" />
          </div>
          <h1 className="font-serif text-lg font-semibold text-ink-900">
            Não foi possível confirmar a sua sessão
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-danger-700">{sessionError}</p>
          <p className="mt-2 text-xs leading-relaxed text-body/70">
            A sessão continua guardada neste dispositivo — não precisa de entrar outra vez se a
            ligação voltar.
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={async () => {
                setRetrying(true);
                try {
                  await retrySession();
                } finally {
                  setRetrying(false);
                }
              }}
              disabled={retrying}
              className="inline-flex items-center justify-center gap-2 rounded-xl border-0 bg-ink-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-cream-100 transition-colors hover:bg-ink-800 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw size={14} className={retrying ? 'animate-spin' : undefined} aria-hidden="true" />
              {retrying ? 'A tentar…' : 'Tentar novamente'}
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(fallbackPage)}
              className="rounded-xl border border-gray-250 bg-transparent px-4 py-2 text-xs font-semibold uppercase tracking-wide text-ink-900 transition-colors hover:bg-cream-200 cursor-pointer"
            >
              Entrar com outra conta
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
