import { ReactNode } from 'react';
import { Bell, Menu, MessageSquare, Moon, Search, Sun } from 'lucide-react';
import { User } from '../../types';
import DashboardProfileMenu from './DashboardProfileMenu';

interface SearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder: string;
}

interface Props {
  title: string;
  /** Linha pequena acima do título. Omitida quando não acrescenta nada. */
  eyebrow?: string;
  /** Id do `<aside>` que o botão do menu abre — o mesmo que a barra lateral usa. */
  sidebarId: string;
  onOpenSidebar: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  unreadMessages?: number;
  onMessages: () => void;
  unreadNotifications?: number;
  onNotifications: () => void;
  user: User | null;
  onAccount: () => void;
  onSettings: () => void;
  onSignOut: () => void;
  /**
   * Só os painéis cuja pesquisa filtra uma página inteira a passam. A barra de
   * administração tinha uma caixa que dizia «pessoas ou cursos» e só filtrava
   * pessoas, por cima da caixa que a página de utilizadores já tem.
   */
  search?: SearchProps;
  /** Espaço para um elemento próprio do painel, à esquerda dos ícones. */
  extra?: ReactNode;
}

const iconButton =
  'flex h-10 w-10 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-cream-150 dark:text-cream-100 dark:hover:bg-ink-800';

/** Barra superior dos três painéis: título da página, conta e atalhos. */
export default function DashboardTopbar({
  title,
  eyebrow,
  sidebarId,
  onOpenSidebar,
  isDarkMode,
  onToggleTheme,
  unreadMessages = 0,
  onMessages,
  unreadNotifications = 0,
  onNotifications,
  user,
  onAccount,
  onSettings,
  onSignOut,
  search,
  extra,
}: Props) {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-cream-250 bg-cream-200/92 px-3 backdrop-blur-xl sm:px-7 dark:border-ink-750 dark:bg-ink-950/92">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Abrir navegação"
          aria-controls={sidebarId}
          className={`${iconButton} lg:hidden`}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          {eyebrow && <p className="text-2xs font-semibold tracking-wide text-muted-strong uppercase">{eyebrow}</p>}
          <h1 className="truncate font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">{title}</h1>
        </div>
      </div>

      {search && (
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            search.onSubmit?.();
          }}
          className="relative hidden min-w-0 flex-1 md:block md:max-w-[320px]"
        >
          <label className="block">
            <span className="sr-only">{search.placeholder}</span>
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-strong"
            />
            <input
              value={search.value}
              onChange={(event) => search.onChange(event.target.value)}
              placeholder={search.placeholder}
              className="ledger-input h-10 pl-9 text-base"
            />
          </label>
        </form>
      )}

      <div className="flex items-center gap-1">
        {extra}
        <button
          type="button"
          onClick={onToggleTheme}
          className={`${iconButton} text-accent dark:text-gold-400`}
          aria-label={isDarkMode ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
        >
          {isDarkMode ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={onMessages}
          className={`relative ${iconButton}`}
          aria-label={unreadMessages > 0 ? `Mensagens, ${unreadMessages} por ler` : 'Mensagens'}
        >
          <MessageSquare size={17} aria-hidden="true" />
          {unreadMessages > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 min-w-4 rounded-full bg-accent px-1 text-center text-2xs font-bold text-white dark:bg-gold-400 dark:text-ink-900"
            >
              {unreadMessages > 9 ? '9+' : unreadMessages}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onNotifications}
          className={`relative ${iconButton}`}
          aria-label={unreadNotifications > 0 ? `Avisos, ${unreadNotifications} por ler` : 'Avisos'}
        >
          <Bell size={17} aria-hidden="true" />
          {unreadNotifications > 0 && (
            <span aria-hidden="true" className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-accent dark:bg-gold-400" />
          )}
        </button>
        <DashboardProfileMenu user={user} onAccount={onAccount} onSettings={onSettings} onSignOut={onSignOut} />
      </div>
    </header>
  );
}
