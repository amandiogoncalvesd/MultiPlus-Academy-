import ChatShell from './messaging/ChatShell';
import { useAuth } from './auth/AuthProvider';
import { useTheme } from '../contexts/ThemeContext';
import { ArrowLeft, Sun, Moon } from 'lucide-react';
import { PageId } from '../types';

interface MessagesPageProps {
  setCurrentPage: (page: PageId) => void;
  previousDashboardPage: PageId;
}

export default function MessagesPage({ setCurrentPage, previousDashboardPage }: MessagesPageProps) {
  const { user } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();

  // Map database roles to ChatShell expected role props ('ADMIN' | 'PROFESSOR' | 'ALUNO')
  const getChatRole = (role?: string): 'ADMIN' | 'PROFESSOR' | 'ALUNO' => {
    if (role === 'ADMIN') return 'ADMIN';
    if (role === 'PROFESSOR') return 'PROFESSOR';
    return 'ALUNO';
  };

  const chatRole = getChatRole(user?.role);

  return (
    <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-cream-150 text-ink-900 dark:bg-ink-950 dark:text-cream-100">
      <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-cream-250 bg-cream-100 px-3 backdrop-blur-md dark:border-ink-800 dark:bg-ink-900/85 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setCurrentPage(previousDashboardPage)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-cream-250 bg-cream-200 px-3 text-sm font-medium text-ink-900 transition-colors hover:bg-cream-250 dark:border-ink-750 dark:bg-ink-800 dark:text-cream-100 dark:hover:bg-ink-750"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Voltar
          </button>

          <span className="hidden h-5 w-px bg-cream-250 dark:bg-ink-750 sm:block" aria-hidden="true" />

          {/* User profile identifier */}
          <div className="flex items-center gap-2">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-accent/20 bg-cream-200 text-xs font-semibold text-accent dark:bg-ink-800 dark:text-gold-400">
                {user?.firstName?.charAt(0).toUpperCase() || 'M'}
              </span>
            )}
            <div className="hidden min-w-0 leading-tight sm:block">
              <p className="truncate text-sm font-semibold text-ink-900 dark:text-cream-100">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-2xs capitalize text-muted-strong">
                {chatRole === 'ADMIN' ? 'Administração' : chatRole === 'PROFESSOR' ? 'Professor' : 'Aluno'}
              </p>
            </div>
          </div>
        </div>

        {/* Brand center label */}
        <div className="hidden md:flex items-center gap-2">
          <img
            src="/brand/multiplus-emblem.png"
            alt=""
            aria-hidden="true"
            width={28}
            height={28}
            className="h-7 w-7 object-contain"
          />
          <span className="font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">
            Mensagens
          </span>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-2">
          {/* Theme switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-cream-200 text-accent transition-colors hover:bg-cream-250 dark:bg-ink-800 dark:text-gold-400 dark:hover:bg-ink-750"
            aria-label={isDarkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
          >
            {isDarkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
          </button>
        </div>
      </header>

      {/* Main Chat component */}
      <main id="messages-main" className="min-h-0 flex-1 overflow-hidden bg-cream-150 p-0 dark:bg-ink-950 sm:p-4 md:p-6">
        <div className="mx-auto h-full min-h-0 max-w-7xl">
          {/* We supply the role prop dynamically */}
          <ChatShell role={chatRole} />
        </div>
      </main>
    </div>
  );
}
