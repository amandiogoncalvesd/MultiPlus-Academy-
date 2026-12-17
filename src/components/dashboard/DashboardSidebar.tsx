import { ComponentType, useEffect, useRef, useState } from 'react';
import { ChevronRight, LogOut, UserCog, X } from 'lucide-react';
import { User } from '../../types';
import { useDialog } from '../../hooks/useDialog';

/** A largura da barra lateral vive num sítio só: o andaime usa a mesma. */
export const SIDEBAR_WIDTH = 248;

export interface NavItem {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number | string; className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  /** Contador à direita — candidaturas por tratar, por exemplo. */
  badge?: number;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

interface Props {
  /** Id do `<aside>`, para o teste e para o `aria-controls` do botão do menu. */
  id: string;
  /** Nome acessível da navegação. */
  label: string;
  /** «Administração», «Área do aluno», «Área do professor». */
  areaLabel: string;
  groups: NavGroup[];
  activeId: string;
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onAccount: () => void;
  onSignOut: () => void;
}

/**
 * A barra lateral dos três painéis.
 *
 * Havia três cópias com o mesmo comportamento e divergências pequenas: 240px de
 * um lado, 248px do outro, um fundo diferente, uma delas sem `inert`. Esta é a
 * versão do aluno — a única das três que já reunia tudo: sair da ordem de foco
 * quando fechada, fechar sozinha ao passar para ecrã largo, e devolver o foco.
 *
 * A navegação é dada por grupos: cada painel descreve o seu percurso, a mecânica
 * é a mesma.
 */
export default function DashboardSidebar({
  id,
  label,
  areaLabel,
  groups,
  activeId,
  isOpen,
  user,
  onClose,
  onNavigate,
  onAccount,
  onSignOut,
}: Props) {
  const panelRef = useRef<HTMLElement | null>(null);
  useDialog(isOpen, onClose, panelRef);

  // Em desktop o painel é estático e sempre visível. Em telemóvel, quando está
  // fechado fica fora do ecrã: tem de sair da ordem de foco e da árvore de
  // acessibilidade, senão o Tab entra num menu invisível.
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
  const initials = `${user?.firstName?.[0] ?? 'M'}${user?.lastName?.[0] ?? ''}`.toUpperCase();

  return (
    <>
      {isOpen && (
        <button
          type="button"
          onClick={onClose}
          aria-hidden="true"
          tabIndex={-1}
          className="fixed inset-0 z-30 bg-ink-950/60 lg:hidden"
        />
      )}

      <aside
        ref={panelRef}
        id={id}
        aria-label={label}
        role={isOpen ? 'dialog' : undefined}
        aria-modal={isOpen ? true : undefined}
        aria-hidden={isHidden || undefined}
        inert={isHidden}
        tabIndex={-1}
        style={{ width: SIDEBAR_WIDTH }}
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-ink-900 text-cream-100 transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-4">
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
              <span className="block font-serif text-base leading-none font-semibold text-cream-100">MultiPlus</span>
              <span className="mt-0.5 block text-2xs font-medium text-gold-400">{areaLabel}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-autofocus
            className="rounded-lg p-2 text-cream-100/60 hover:bg-white/[0.06] hover:text-cream-100 lg:hidden"
            aria-label="Fechar menu"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label={label}>
          {groups.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              <p className="mb-1 px-3 text-2xs font-semibold text-white/60">{group.label}</p>
              <ul>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeId === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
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
                          <Icon size={17} />
                        </span>
                        <span className="flex-1">{item.label}</span>
                        {item.badge ? (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1.5 text-2xs font-bold text-ink-900">
                            {item.badge}
                            <span className="sr-only"> por tratar</span>
                          </span>
                        ) : null}
                        {active && <ChevronRight size={14} aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/[0.08] p-3">
          <button
            type="button"
            onClick={() => {
              onAccount();
              onClose();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-white/[0.06]"
          >
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt=""
                width={36}
                height={36}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-sm font-semibold text-white"
                aria-hidden="true"
              >
                {initials}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <b className="block truncate text-sm leading-tight font-semibold text-cream-100">
                {user?.firstName} {user?.lastName}
              </b>
              <small className="mt-0.5 block text-2xs text-white/50">A minha conta</small>
            </span>
          </button>
          <button
            type="button"
            onClick={onAccount}
            className="mt-1.5 flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <UserCog size={15} aria-hidden="true" />
            Editar perfil e palavra-passe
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
