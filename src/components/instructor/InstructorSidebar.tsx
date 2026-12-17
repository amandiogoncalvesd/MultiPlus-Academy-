import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronRight,
  ClipboardCheck,
  LogOut,
  MessageSquare,
  Plus,
  Settings,
  User as UserIcon,
  Users,
  X,
  UserCog,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { User } from '../../types';
import { useDialog } from '../../hooks/useDialog';
import { goToPage } from '../../lib/router';

export type InstructorTab =
  | 'dashboard'
  | 'cursos'
  | 'criar-curso'
  | 'alunos'
  | 'avaliacoes'
  | 'academico'
  | 'certificados'
  | 'calendario'
  | 'mensagens'
  | 'relatorios'
  | 'perfil'
  | 'configuracoes';

interface Props {
  activeTab: InstructorTab;
  open: boolean;
  user: User | null;
  onClose: () => void;
  onNavigate: (tab: InstructorTab) => void;
  onMessages: () => void;
  onSignOut: () => void;
}

/* Mesma gramática da navegação do aluno: grupos por tarefa, alvos ≥40 px. */
const groups: Array<{
  label: string;
  items: Array<{ id: InstructorTab | 'messages'; label: string; icon: React.ReactNode }>;
}> = [
  {
    label: 'Hoje',
    items: [
      { id: 'dashboard', label: 'Visão geral', icon: <BarChart3 size={17} /> },
      { id: 'calendario', label: 'Agenda letiva', icon: <CalendarDays size={17} /> },
      { id: 'messages', label: 'Mensagens', icon: <MessageSquare size={17} /> },
    ],
  },
  {
    label: 'Ensino',
    items: [
      { id: 'cursos', label: 'Meus cursos', icon: <BookOpen size={17} /> },
      { id: 'criar-curso', label: 'Criar curso', icon: <Plus size={17} /> },
      { id: 'alunos', label: 'Meus alunos', icon: <Users size={17} /> },
      { id: 'avaliacoes', label: 'Avaliações', icon: <ClipboardCheck size={17} /> },
      { id: 'academico', label: 'Turma e pauta', icon: <BookOpen size={17} /> },
      { id: 'relatorios', label: 'Progresso', icon: <BarChart3 size={17} /> },
    ],
  },
  {
    label: 'Resultados',
    items: [{ id: 'certificados', label: 'Certificados', icon: <Award size={17} /> }],
  },
  {
    label: 'Conta',
    items: [
      { id: 'perfil', label: 'Meu perfil', icon: <UserIcon size={17} /> },
      { id: 'configuracoes', label: 'Preferências', icon: <Settings size={17} /> },
    ],
  },
];

export default function InstructorSidebar({
  activeTab,
  open,
  user,
  onClose,
  onNavigate,
  onMessages,
  onSignOut,
}: Props) {
  const panelRef = useRef<HTMLElement | null>(null);
  useDialog(open, onClose, panelRef);

  // Em desktop o painel é estático; fechado no telemóvel sai da ordem de foco.
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches,
  );
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const sync = () => {
      setIsDesktop(query.matches);
      if (query.matches && open) onClose();
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [open, onClose]);
  const isHidden = !isDesktop && !open;

  return (
    <>
      {open && (
        <button
          type="button"
          onClick={onClose}
          aria-hidden="true"
          tabIndex={-1}
          className="fixed inset-0 z-40 bg-ink-950/60 lg:hidden"
        />
      )}
      <aside
        ref={panelRef}
        id="instructor-sidebar"
        aria-label="Menu do professor"
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-hidden={isHidden || undefined}
        inert={isHidden}
        tabIndex={-1}
        className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col bg-ink-900 text-cream-100 transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <a href="/" className="flex items-center gap-2.5 rounded-lg" aria-label="MultiPlus Academy — site">
            <img src="/brand/multiplus-symbol-white.png" alt="" width={32} height={32} className="h-8 w-8 object-contain" />
            <span>
              <span className="block font-serif text-base font-semibold leading-none text-white">MultiPlus</span>
              <span className="mt-0.5 block text-2xs font-medium text-gold-400">Área do professor</span>
            </span>
          </a>
          <button
            type="button"
            onClick={onClose}
            data-autofocus
            className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Fechar menu"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              <p className="mb-1 px-3 text-2xs font-semibold text-white/60">{group.label}</p>
              <ul>
                {group.items.map((item) => {
                  const active = item.id !== 'messages' && item.id === activeTab;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.id === 'messages') onMessages();
                          else onNavigate(item.id);
                          onClose();
                        }}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors ${
                          active
                            ? 'bg-white/10 font-semibold text-white'
                            : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <span className={active ? 'text-gold-400' : 'text-white/50'} aria-hidden="true">
                          {item.icon}
                        </span>
                        <span className="flex-1">{item.label}</span>
                        {active && <ChevronRight size={14} className="text-gold-400" aria-hidden="true" />}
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
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt=""
                width={36}
                height={36}
                className="h-9 w-9 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white">
                {user?.firstName?.[0] ?? 'P'}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-tight text-white">
                {user?.firstName || 'Professor'} {user?.lastName || ''}
              </p>
              <p className="truncate text-2xs text-white/50">Professor</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onNavigate('perfil');
                onClose();
              }}
              className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Ver perfil"
            >
              <UserIcon size={16} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => goToPage('account')}
            className="mt-1.5 flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <UserCog size={15} aria-hidden="true" />
            A minha conta
          </button>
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
