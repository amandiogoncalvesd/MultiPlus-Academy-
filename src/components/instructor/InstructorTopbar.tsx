import { Bell, Menu, MessageSquare, Moon, Search, Sun } from 'lucide-react';
import { User } from '../../types';
import { InstructorTab } from './InstructorSidebar';

interface Props {
  activeTab: InstructorTab;
  user: User | null;
  isDark: boolean;
  search: string;
  unreadMessages: number;
  notificationCount: number;
  onSearch: (v: string) => void;
  onMenu: () => void;
  isSidebarOpen: boolean;
  onTheme: () => void;
  onMessages: () => void;
  onNotifications: () => void;
  onProfile: () => void;
}

const labels: Record<InstructorTab, string> = {
  dashboard: 'Visão geral',
  cursos: 'Meus cursos',
  'criar-curso': 'Criar curso',
  alunos: 'Meus alunos',
  avaliacoes: 'Avaliações',
  academico: 'Turma e avaliação',
  certificados: 'Certificados',
  calendario: 'Agenda letiva',
  mensagens: 'Mensagens',
  relatorios: 'Progresso',
  perfil: 'Meu perfil',
  configuracoes: 'Preferências',
};

export default function InstructorTopbar(p: Props) {
  const name = `${p.user?.firstName || 'Professor'} ${p.user?.lastName || ''}`.trim();
  const iconButton = 'flex h-10 w-10 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-cream-150 dark:text-cream-100 dark:hover:bg-ink-800';

  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-cream-250 bg-cream-200/92 px-3 backdrop-blur-xl dark:border-ink-750 dark:bg-ink-950/92 sm:px-7">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={p.onMenu}
          className="flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-white dark:hover:bg-ink-800 lg:hidden"
          aria-label="Abrir menu de navegação"
          aria-controls="instructor-sidebar"
          aria-expanded={p.isSidebarOpen}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <p className="text-2xs font-semibold text-accent dark:text-gold-400">Área do professor</p>
          <h1 className="truncate font-serif text-lg font-semibold text-ink-900 dark:text-white">{labels[p.activeTab]}</h1>
        </div>
      </div>

      <label className="relative hidden flex-1 md:block md:max-w-[340px]">
        <span className="sr-only">Pesquisar cursos ou alunos</span>
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-strong" aria-hidden="true" />
        <input
          value={p.search}
          onChange={(event) => p.onSearch(event.target.value)}
          placeholder="Pesquisar cursos ou alunos"
          className="h-10 w-full rounded-lg border border-cream-250 bg-white pl-9 pr-3 text-sm text-ink-900 placeholder:text-muted-strong focus:border-accent dark:border-ink-750 dark:bg-ink-900 dark:text-white"
        />
      </label>

      <div className="flex shrink-0 items-center gap-1">
        <button type="button" onClick={p.onTheme} className={iconButton} aria-label={p.isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}>
          {p.isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={p.onMessages}
          className={`relative ${iconButton}`}
          aria-label={`Abrir mensagens${p.unreadMessages > 0 ? `, ${p.unreadMessages} não lidas` : ''}`}
        >
          <MessageSquare size={17} aria-hidden="true" />
          {p.unreadMessages > 0 && (
            <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-accent px-1 text-center text-2xs font-bold text-white">
              {p.unreadMessages > 9 ? '9+' : p.unreadMessages}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={p.onNotifications}
          className={`relative ${iconButton}`}
          aria-label={`Abrir avisos${p.notificationCount ? `, ${p.notificationCount} novos` : ''}`}
        >
          <Bell size={17} aria-hidden="true" />
          {p.notificationCount > 0 && (
            <span aria-hidden="true" className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent ring-2 ring-cream-200 dark:ring-ink-950" />
          )}
        </button>
        <button
          type="button"
          onClick={p.onProfile}
          className="flex min-h-10 items-center gap-2 rounded-lg px-1 transition-colors hover:bg-cream-150 dark:hover:bg-ink-800"
          aria-label="Abrir perfil"
        >
          {p.user?.avatarUrl ? (
            <img
              width={32}
              height={32}
              src={p.user.avatarUrl}
              alt=""
              className="h-8 w-8 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-250 text-xs font-bold text-accent-strong dark:bg-ink-750 dark:text-gold-400">
              {name[0]}
            </span>
          )}
          <span className="hidden max-w-28 truncate text-xs font-semibold text-ink-900 dark:text-white sm:block">{name}</span>
        </button>
      </div>
    </header>
  );
}
