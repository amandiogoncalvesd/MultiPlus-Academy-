import { Bell, Menu, MessageSquare, Moon, Sun } from 'lucide-react';
import { User } from '../../types';
import { AdminTab } from './AdminSidebar';
import ProfileMenu from './ProfileMenu';

interface Props {
  activeTab: AdminTab;
  user: User | null;
  isDarkMode: boolean;
  unreadMessages: number;
  unreadNotifications: number;
  onOpenSidebar: () => void;
  onToggleTheme: () => void;
  onMessages: () => void;
  onNotifications: () => void;
  onAccount: () => void;
  onSettings: () => void;
  onSignOut: () => void;
}

const labels: Record<AdminTab, string> = {
  dashboard: 'Visão geral',
  utilizadores: 'Utilizadores',
  candidaturas: 'Candidaturas',
  cursos: 'Cursos',
  estrutura: 'Estrutura académica',
  certificados: 'Certificados',
  notificacoes: 'Avisos',
  auditoria: 'Histórico',
  integracoes: 'Integrações',
  configuracoes: 'Configurações',
};

export default function AdminTopbar(p: Props) {
  return (
    <header
      className={`sticky top-0 z-30 flex h-[64px] items-center justify-between gap-4 border-b px-4 sm:px-7 backdrop-blur-md transition-colors ${
        p.isDarkMode
          ? 'border-ink-800 bg-ink-900/92 text-cream-100'
          : 'border-border bg-background/92 text-foreground'
      }`}
    >
      {/* Left — hamburger + label */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={p.onOpenSidebar}
          className="flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-white/[0.06] lg:hidden"
          aria-label="Abrir navegação"
        >
          <Menu size={20} />
        </button>
        <div className="min-w-0">
          <p className="ledger-eyebrow">Centro de operação</p>
          <h1 className="truncate font-serif text-lg font-semibold">{labels[p.activeTab]}</h1>
        </div>
      </div>

      {/* Right — actions */}
      <div className="flex items-center gap-1">
        <button
          onClick={p.onToggleTheme}
          className="flex h-10 w-10 items-center justify-center rounded-full text-accent transition-colors hover:bg-accent/10"
          aria-label={p.isDarkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
        >
          {p.isDarkMode ? (
            <Sun size={17} aria-hidden="true" />
          ) : (
            <Moon size={17} aria-hidden="true" />
          )}
        </button>
        <button
          onClick={p.onMessages}
          className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/[0.06]"
          aria-label={`Abrir mensagens${p.unreadMessages > 0 ? `, ${p.unreadMessages} não lidas` : ''}`}
        >
          <MessageSquare size={17} aria-hidden="true" />
          {p.unreadMessages > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 min-w-4 rounded-full bg-accent px-1 text-center text-2xs font-bold text-white"
            >
              {p.unreadMessages > 9 ? '9+' : p.unreadMessages}
            </span>
          )}
        </button>
        <button
          onClick={p.onNotifications}
          className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/[0.06]"
          aria-label={`Abrir avisos${p.unreadNotifications > 0 ? `, ${p.unreadNotifications} novos` : ''}`}
        >
          <Bell size={17} aria-hidden="true" />
          {p.unreadNotifications > 0 && (
            <span
              aria-hidden="true"
              className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent"
            />
          )}
        </button>
        <ProfileMenu
          user={p.user}
          onAccount={p.onAccount}
          onSettings={p.onSettings}
          onSignOut={p.onSignOut}
        />
      </div>
    </header>
  );
}
