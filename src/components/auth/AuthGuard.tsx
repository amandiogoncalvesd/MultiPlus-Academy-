import React, { useEffect } from 'react';
import { useAuth } from './AuthProvider';
import { PageId } from '../../types';
import LoadingSpinner from '../ui/LoadingSpinner';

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
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      rememberReturnTo(window.location.pathname);
      setCurrentPage(fallbackPage);
    }
  }, [user, loading, setCurrentPage, fallbackPage]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner text="A confirmar a sua sessão…" />
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
