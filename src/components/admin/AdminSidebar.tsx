import {
  Activity,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronRight,
  FileCheck2,
  Inbox,
  MessageSquare,
  Network,
  Settings,
  Users,
  X,
  LogOut,
  UserCog,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { User } from '../../types';
import { useDialog } from '../../hooks/useDialog';
import { goToPage } from '../../lib/router';

export type AdminTab = 'dashboard' | 'utilizadores' | 'candidaturas' | 'cursos' | 'estrutura' | 'certificados' | 'notificacoes' | 'auditoria' | 'integracoes' | 'configuracoes' | 'perfil';

interface Props {
  activeTab: AdminTab;
  isOpen: boolean;
  user: User | null;
  pendingApplications?: number;
  onClose: () => void;
  onNavigate: (tab: AdminTab) => void;
  onMessages: () => void;
  onSignOut: () => void;
}

const items: Array<{ id: AdminTab | 'messages'; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Visão geral', icon: <Activity size={17} /> },
  { id: 'utilizadores', label: 'Utilizadores', icon: <Users size={17} /> },
  { id: 'candidaturas', label: 'Candidaturas', icon: <Inbox size={17} /> },
  { id: 'cursos', label: 'Cursos', icon: <BookOpen size={17} /> },
  { id: 'estrutura', label: 'Estrutura acadêmica', icon: <CalendarDays size={17} /> },
  { id: 'certificados', label: 'Certificados', icon: <FileCheck2 size={17} /> },
  { id: 'messages', label: 'Mensagens', icon: <MessageSquare size={17} /> },
  { id: 'notificacoes', label: 'Avisos', icon: <Bell size={17} /> },
  { id: 'auditoria', label: 'Histórico', icon: <Activity size={17} /> },
  { id: 'integracoes', label: 'Integrações', icon: <Network size={17} /> },
  { id: 'configuracoes', label: 'Configurações', icon: <Settings size={17} /> },
];

export default function AdminSidebar({ activeTab, isOpen, user, pendingApplications = 0, onClose, onNavigate, onMessages, onSignOut }: Props) {

  const panelRef = useRef<HTMLElement | null>(null);
  useDialog(isOpen, onClose, panelRef);

  // Em desktop o painel é estático; fechado no telemóvel sai da ordem de foco.
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches,
  );
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const sync = () => {
      setIsDesktop(query.matches);
      if (query.matches && isOpen) onClose();
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [isOpen, onClose]);
  const isHidden = !isDesktop && !isOpen;
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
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
        id="admin-sidebar"
        aria-label="Menu de administração"
        role={isOpen ? 'dialog' : undefined}
        aria-modal={isOpen ? true : undefined}
        aria-hidden={isHidden || undefined}
        inert={isHidden}
        tabIndex={-1}
        className={`fixed inset-y-0 left-0 z-50 flex w-[240px] flex-col bg-ink-900 text-cream-100 transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header — brand */}
        <div className="flex h-[64px] items-center justify-between border-b border-white/[0.08] px-5">
          <div className="flex items-center gap-2.5">
            <img
              src="/brand/multiplus-symbol-white.png"
              alt=""
              aria-hidden="true"
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
            />
            <span>
              <span className="block font-serif text-base font-semibold leading-none text-cream-100">MultiPlus</span>
              <span className="mt-0.5 block text-2xs font-medium text-gold-400">Administração</span>
            </span>
          </div>
          <button type="button" onClick={onClose} data-autofocus className="rounded-lg p-2 text-cream-100/60 hover:bg-white/[0.06] hover:text-cream-100 lg:hidden" aria-label="Fechar menu">
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Navegação administrativa">
          <p className="mb-1 px-3 text-2xs font-semibold text-white/60">Gestão da academia</p>
          {items.map((item) => {
            const active = item.id !== 'messages' && activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'messages') onMessages();
                  else onNavigate(item.id);
                  onClose();
                }}
                aria-current={active ? 'page' : undefined}
                className={`group flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors ${
                  active
                    ? 'bg-white/10 font-semibold text-white'
                    : 'text-white/70 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span className={active ? 'text-gold-400' : 'text-white/50'} aria-hidden="true">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {item.id === 'candidaturas' && pendingApplications > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1.5 text-2xs font-bold text-ink-900">
                    {pendingApplications}
                    <span className="sr-only"> candidaturas pendentes</span>
                  </span>
                )}
                {active && <ChevronRight size={14} aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        {/* Footer — user + logout */}
        <div className="border-t border-white/[0.08] p-4">
          <button
            onClick={() => { onNavigate('perfil'); onClose(); }}
            className="flex w-full items-center gap-3 rounded-lg p-2 hover:bg-white/[0.06] transition-colors"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-gold-400/30 bg-ink-750 text-sm font-bold text-gold-400">
              {user?.firstName?.[0] || 'A'}
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-xs font-semibold text-cream-100">{user?.firstName || 'Administrador'} {user?.lastName || ''}</b>
              <small className="mt-0.5 block text-2xs text-white/50">Perfil e preferências</small>
            </span>
          </button>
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
