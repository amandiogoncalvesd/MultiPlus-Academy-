import { BookOpen, CalendarDays, ClipboardCheck, LayoutDashboard, MessageSquare } from 'lucide-react';

export type StudentTab =
  | 'dashboard'
  | 'courses'
  | 'calendar'
  | 'materials'
  | 'tasks'
  | 'grades'
  | 'academic'
  | 'messages'
  | 'certificates'
  | 'progress'
  | 'notifications'
  | 'profile'
  | 'settings';

interface StudentBottomNavProps {
  activeTab: StudentTab;
  setActiveTab: (tab: StudentTab) => void;
  setCurrentPage: (page: 'messages') => void;
  unreadMessagesCount: number;
}

const ITEMS: Array<{
  id: StudentTab;
  label: string;
  icon: typeof LayoutDashboard;
  isExternal?: boolean;
}> = [
  { id: 'dashboard', label: 'Início', icon: LayoutDashboard },
  { id: 'courses', label: 'Aulas', icon: BookOpen },
  { id: 'tasks', label: 'Tarefas', icon: ClipboardCheck },
  { id: 'calendar', label: 'Agenda', icon: CalendarDays },
  { id: 'messages', label: 'Mensagens', icon: MessageSquare, isExternal: true },
];

/**
 * Navegação inferior do aluno em ecrãs estreitos: os cinco destinos usados
 * todas as semanas. O resto continua no menu lateral.
 */
export default function StudentBottomNav({
  activeTab,
  setActiveTab,
  setCurrentPage,
  unreadMessagesCount,
}: StudentBottomNavProps) {
  return (
    <nav
      aria-label="Navegação rápida"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-cream-250 bg-cream-100/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden dark:border-ink-800 dark:bg-ink-900/95"
    >
      <ul className="mx-auto flex max-w-lg">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.isExternal ? false : activeTab === item.id;
          return (
            <li key={item.id} className="flex-1">
              <button
                type="button"
                onClick={() => {
                  if (item.isExternal) setCurrentPage('messages');
                  else setActiveTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-2xs font-semibold ${
                  isActive
                    ? 'text-accent dark:text-gold-400'
                    : 'text-muted-strong hover:text-ink-900 dark:hover:text-cream-100'
                }`}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{item.label}</span>
                {item.id === 'messages' && unreadMessagesCount > 0 && (
                  <span className="absolute right-1/4 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none text-white">
                    {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                    <span className="sr-only"> mensagens não lidas</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
