import * as React from 'react';
import { User } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../../lib/supabase/client';
import { 
  Menu, 
  Search, 
  Flame, 
  Moon, 
  Sun, 
  MessageSquare, 
  Bell, 
  ChevronDown, 
  User as UserIcon, 
  Settings, 
  Award
} from 'lucide-react';

/** Nome legível de cada aba — a mesma linguagem da sidebar. */
export const TAB_TITLES: Record<string, string> = {
  dashboard: 'Início',
  courses: 'Aulas e cursos',
  calendar: 'Agenda',
  materials: 'Materiais',
  tasks: 'Tarefas',
  grades: 'Notas',
  academic: 'Percurso académico',
  certificates: 'Certificados',
  progress: 'Progresso',
  notifications: 'Avisos',
  profile: 'Perfil',
  settings: 'Preferências',
};

interface StudentTopbarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  setCurrentPage: (page: any) => void;
  currentUser: User | null;
  isMobileSidebarOpen: boolean;
  setIsMobileSidebarOpen: (isOpen: boolean) => void;
  isHighContrast: boolean;
  themeMode: 'dark' | 'light';
  toggleTheme: () => void;
  streakCount: number;
  unreadMessagesCount: number;
  notifications: any[];
  setNotifications: React.Dispatch<React.SetStateAction<any[]>>;
  isNotificationsOpen: boolean;
  setIsNotificationsOpen: (isOpen: boolean) => void;
  isUserMenuOpen: boolean;
  setIsUserMenuOpen: (isOpen: boolean) => void;
  globalSearch: string;
  setGlobalSearch: (search: string) => void;
  handleGlobalSearchSubmit: (e: React.FormEvent) => void;
  cardThemeClass: string;
}

export default function StudentTopbar({
  activeTab,
  setActiveTab,
  setCurrentPage,
  currentUser,
  isMobileSidebarOpen,
  setIsMobileSidebarOpen,
  isHighContrast,
  themeMode,
  toggleTheme,
  streakCount,
  unreadMessagesCount,
  notifications,
  setNotifications,
  isNotificationsOpen,
  setIsNotificationsOpen,
  isUserMenuOpen,
  setIsUserMenuOpen,
  globalSearch,
  setGlobalSearch,
  handleGlobalSearchSubmit,
  cardThemeClass
}: StudentTopbarProps) {
  const notificationRegionRef = React.useRef<HTMLDivElement>(null);
  const profileRegionRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const dismissFloatingPanels = (event: PointerEvent) => {
      const target = event.target as Node;
      if (isNotificationsOpen && !notificationRegionRef.current?.contains(target)) setIsNotificationsOpen(false);
      if (isUserMenuOpen && !profileRegionRef.current?.contains(target)) setIsUserMenuOpen(false);
    };
    const dismissWithEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsNotificationsOpen(false);
      setIsUserMenuOpen(false);
    };
    document.addEventListener('pointerdown', dismissFloatingPanels);
    document.addEventListener('keydown', dismissWithEscape);
    return () => {
      document.removeEventListener('pointerdown', dismissFloatingPanels);
      document.removeEventListener('keydown', dismissWithEscape);
    };
  }, [isNotificationsOpen, isUserMenuOpen, setIsNotificationsOpen, setIsUserMenuOpen]);

  return (
    <header className={`min-h-16 px-3 sm:px-6 border-b flex items-center justify-between sticky top-0 z-30 transition-colors ${
      isHighContrast ? 'bg-black border-yellow-500 text-yellow-300' : themeMode === 'dark' ? 'bg-ink-900 border-ink-800 text-cream-100' : 'bg-white border-slate-200/60 text-body'
    }`}>
      {/* Topbar Left - Hamburger and section headers */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => setIsMobileSidebarOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-transparent text-current transition-all hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Abrir menu de navegação"
          aria-controls="student-sidebar"
          aria-expanded={isMobileSidebarOpen}
        >
          <Menu size={20} />
        </button>
        
        <div className="hidden sm:block text-left">
          <span className="block text-2xs font-semibold text-muted-strong">Área do aluno</span>
          <h2 className="m-0 font-serif text-sm font-semibold text-ink-900 dark:text-cream-100">{TAB_TITLES[activeTab] ?? 'Início'}</h2>
        </div>
      </div>

      {/* Topbar Center Search bar */}
      <form onSubmit={handleGlobalSearchSubmit} className="hidden md:flex relative w-64">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-strong">
          <Search size={14} />
        </span>
        <label htmlFor="student-global-search" className="sr-only">Pesquisar no portal do aluno</label>
        <input
          id="student-global-search"
          type="text"
          placeholder="Pesquisar aulas, cursos, certificados"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
          className="w-full rounded-lg border border-cream-250 bg-white py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-muted-strong dark:border-ink-750 dark:bg-ink-900 dark:text-cream-100"
        />
      </form>

      {/* Topbar Right - Actions buttons widgets */}
      <div className="flex items-center gap-2 sm:gap-4 text-xs">
        
        {/* Streak Indicator widget */}
        <div className="hidden sm:flex items-center gap-1 bg-orange-50 dark:bg-orange-950/20 px-2.5 py-1 rounded-full border border-orange-100 dark:border-orange-900/30 text-orange-600 font-bold font-mono text-xs">
          <Flame size={12} fill="currentColor" aria-hidden="true" />
          <span>{streakCount} {streakCount === 1 ? 'dia' : 'dias'}</span>
          <span className="sr-only">seguidos de estudo</span>
        </div>

        {/* Accessibility swift switch */}
        <button 
          onClick={toggleTheme}
          className="flex h-10 w-10 items-center justify-center rounded-full border-0 bg-cream-150 text-accent transition-colors hover:bg-cream-250 dark:bg-ink-800 dark:text-gold-400"
          aria-label={themeMode === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
        >
          {themeMode === 'light' ? <Moon size={14} /> : <Sun size={14} />}
        </button>

        {/* Quick Access Messages Page icon with unread badge */}
        <button
          onClick={() => setCurrentPage('messages')}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border-0 bg-cream-150 transition-colors hover:bg-cream-250 dark:bg-ink-800"
          aria-label={`Abrir mensagens${unreadMessagesCount > 0 ? `, ${unreadMessagesCount} não lidas` : ''}`}
        >
          <MessageSquare size={16} className="text-accent dark:text-gold-400" aria-hidden="true" />
          {unreadMessagesCount > 0 && (
            <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-2xs font-bold text-white">
              {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
            </span>
          )}
        </button>

        {/* Notification Drawer controller */}
        <div ref={notificationRegionRef} className="relative">
          <button 
            type="button"
            onClick={() => { setIsNotificationsOpen(!isNotificationsOpen); setIsUserMenuOpen(false); }}
            aria-expanded={isNotificationsOpen}
            aria-controls="student-notifications-popover"
            aria-haspopup="dialog"
            aria-label={`Notificações${notifications.filter(n => !n.read).length ? `, ${notifications.filter(n => !n.read).length} não lida(s)` : ''}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border-0 bg-cream-150 text-ink-900 transition-colors hover:bg-cream-250 dark:bg-ink-800 dark:text-cream-100"
          >
            <Bell size={16} aria-hidden="true" />
            {notifications.filter(n => !n.read).length > 0 && (
              <span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-gold-600 ring-2 ring-white dark:ring-ink-900" />
            )}
            {notifications.filter(n => !n.read).length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white flex items-center justify-center text-2xs font-bold">
                {notifications.filter(n => !n.read).length}
              </span>
            )}
          </button>

          <AnimatePresence>
            {isNotificationsOpen && (
              <motion.div 
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.15 }}
                id="student-notifications-popover"
                role="dialog" aria-label="Notificações" aria-modal="false" className={`fixed inset-x-3 top-[4.5rem] max-h-[70dvh] overflow-hidden sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 rounded-2xl p-4 shadow-2xl text-left ${cardThemeClass} z-50`}
              >
                <div className="flex items-center justify-between border-b border-cream-250 pb-2 dark:border-ink-750">
                  <span className="text-xs font-semibold text-muted-strong">Avisos recentes</span>
                  <button 
                    onClick={async () => {
                      if (!currentUser?.id) return;
                      await supabase
                        .from('notifications')
                        .update({ read: true })
                        .eq('user_id', currentUser.id)
                        .eq('read', false);
                      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                    }}
                    className="rounded text-xs font-semibold text-accent underline-offset-4 hover:underline dark:text-gold-400"
                  >
                    Marcar tudo lido
                  </button>
                </div>
                <div className="mt-2 max-h-[52dvh] space-y-1 divide-y divide-gray-100 overflow-y-auto pr-1">
                  {notifications.length === 0 ? (
                    <p className="text-muted-strong text-center py-4 m-0 text-2xs">Sem novas notificações</p>
                  ) : (
                    notifications.map(n => (
                      <div key={n.id} className={`flex gap-2 rounded-xl px-2 py-2.5 text-xs ${n.read ? 'text-muted-strong' : 'bg-gold-600/5 text-ink-900 dark:text-cream-100'} dark:text-gray-300`}>
                        <div className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${n.read ? 'bg-gray-200' : 'bg-gold-600'}`} />
                        <div className="min-w-0"><p className="m-0 leading-snug">{n.text}</p><time dateTime={n.created_at ?? undefined} className="mt-1 block text-2xs tabular text-muted-strong">{n.created_at ? new Date(n.created_at).toLocaleString('pt-AO', { dateStyle: 'short', timeStyle: 'short' }) : 'Agora'}</time></div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Quick Profile Dropdown Menu */}
        <div ref={profileRegionRef} className="relative">
          <button 
            type="button"
            onClick={() => { setIsUserMenuOpen(!isUserMenuOpen); setIsNotificationsOpen(false); }}
            aria-expanded={isUserMenuOpen}
            aria-controls="student-profile-popover"
            aria-haspopup="menu"
            aria-label="Abrir menu do perfil"
            className="flex min-h-10 items-center gap-1 rounded-lg border-0 bg-transparent px-1 text-ink-900 transition-colors hover:bg-slate-100 dark:text-cream-100 dark:hover:bg-slate-800"
          >
            {currentUser?.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.firstName}
                className="h-6 w-6 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="h-6 w-6 rounded-full bg-gold-600 text-slate-950 font-bold flex items-center justify-center font-mono">
                {currentUser?.firstName ? currentUser.firstName[0] : 'A'}
              </span>
            )}
            <ChevronDown size={12} />
          </button>

          <AnimatePresence>
            {isUserMenuOpen && (
              <motion.div 
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.15 }}
                id="student-profile-popover"
                role="menu"
                aria-label="Menu do perfil"
                className={`absolute right-0 mt-2 w-48 rounded-xl p-2 shadow-xl text-left ${cardThemeClass} z-50`}
              >
                {[
                  { tab: 'profile', text: 'Meu Perfil Académico', id: <UserIcon size={12} /> },
                  { tab: 'settings', text: 'Configurações de Ecrã', id: <Settings size={12} /> }
                ].map(act => (
                  <button
                    key={act.tab}
                    onClick={() => {
                      setActiveTab(act.tab as any);
                      setIsUserMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 p-2 hover:bg-cream-200 dark:hover:bg-slate-700/50 rounded-lg text-2xs text-muted-strong dark:text-gray-200 text-left cursor-pointer border-0"
                  >
                    {act.id}
                    <span>{act.text}</span>
                  </button>
                ))}
                <div className="my-1 border-t border-border pb-1" />
                <a
                  href="/verificar-certificado"
                  className="flex w-full items-center gap-2 rounded-lg p-2 text-sm text-muted-strong hover:bg-cream-200 dark:hover:bg-slate-700/50"
                >
                  <Award size={14} />
                  <span>Verificar certificado</span>
                </a>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </header>
  );
}
