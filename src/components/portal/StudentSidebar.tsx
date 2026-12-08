import { User } from '../../types';
import type { StudentTab } from './StudentBottomNav';
import {
  X,
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  FileText,
  ClipboardCheck,
  MessageSquare,
  Award,
  Bell,
  GraduationCap,
  User as UserIcon,
  LogOut,
} from 'lucide-react';

interface StudentSidebarProps {
  activeTab: StudentTab;
  setActiveTab: (tab: StudentTab) => void;
  setCurrentPage: (page: any) => void;
  currentUser: User | null;
  onSignOut: () => void;
  isMobileSidebarOpen: boolean;
  setIsMobileSidebarOpen: (isOpen: boolean) => void;
  isHighContrast: boolean;
  themeMode: 'dark' | 'light';
}

/* Navegação do aluno — sete destinos, agrupados por tarefa.
   O que não é usado semanalmente vive no menu de perfil da topbar. */
const GROUPS: Array<{
  label: string;
  items: Array<{ id: StudentTab | 'messages'; label: string; icon: typeof LayoutDashboard }>;
}> = [
  {
    label: 'Estudar',
    items: [
      { id: 'dashboard', label: 'Início', icon: LayoutDashboard },
      { id: 'courses', label: 'Aulas', icon: BookOpen },
      { id: 'materials', label: 'Materiais', icon: FileText },
      { id: 'calendar', label: 'Agenda', icon: CalendarDays },
    ],
  },
  {
    label: 'Percurso',
    items: [
      { id: 'tasks', label: 'Tarefas', icon: ClipboardCheck },
      { id: 'grades', label: 'Notas', icon: GraduationCap },
      { id: 'certificates', label: 'Certificados', icon: Award },
    ],
  },
  {
    label: 'Apoio',
    items: [
      { id: 'messages', label: 'Mensagens', icon: MessageSquare },
      { id: 'notifications', label: 'Avisos', icon: Bell },
    ],
  },
];

export default function StudentSidebar({
  activeTab,
  setActiveTab,
  setCurrentPage,
  currentUser,
  onSignOut,
  isMobileSidebarOpen,
  setIsMobileSidebarOpen,
  isHighContrast,
}: StudentSidebarProps) {
  const initials = `${currentUser?.firstName?.[0] ?? 'A'}${currentUser?.lastName?.[0] ?? ''}`;

  return (
    <>
      {isMobileSidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-ink-950/50 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-label="Fechar navegação"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col transition-transform duration-200 lg:translate-x-0 ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isHighContrast ? 'border-r-4 border-yellow-400 bg-black' : 'bg-ink-900'}`}
        aria-label="Navegação do aluno"
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <a href="/" className="flex items-center gap-2.5 rounded-lg" aria-label="MultiPlus Academy — site">
            <img src="/brand/multiplus-academy-logo-original.png" alt="" width={32} height={32} className="h-8 w-auto" />
            <span>
              <span className="block font-serif text-base font-semibold leading-none text-white">MultiPlus</span>
              <span className="mt-0.5 block text-2xs font-medium text-gold-400">Área do aluno</span>
            </span>
          </a>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Fechar navegação"
            autoFocus
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Secções">
          {GROUPS.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              <p className="mb-1 px-3 text-2xs font-semibold text-white/45">{group.label}</p>
              <ul>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id !== 'messages' && activeTab === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.id === 'messages') setCurrentPage('messages');
                          else setActiveTab(item.id);
                          setIsMobileSidebarOpen(false);
                        }}
                        aria-current={isActive ? 'page' : undefined}
                        className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors ${
                          isActive
                            ? 'bg-white/10 font-semibold text-white'
                            : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <Icon
                          size={17}
                          className={isActive ? 'text-gold-400' : 'text-white/50'}
                          aria-hidden="true"
                        />
                        <span className="flex-1">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-lg p-1.5">
            {currentUser?.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt=""
                className="h-9 w-9 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white">
                {initials}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight text-white">
                {currentUser?.firstName} {currentUser?.lastName}
              </p>
              <p className="truncate text-2xs text-white/50">Aluno</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Ver perfil"
            >
              <UserIcon size={16} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-1.5 flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <LogOut size={15} aria-hidden="true" />
            Terminar sessão
          </button>
        </div>
      </aside>
    </>
  );
}
