import { LogOut, Settings2, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { User } from '../../types';

interface Props {
  user: User | null;
  onAccount: () => void;
  onSettings: () => void;
  onSignOut: () => void;
}

/**
 * Menu do canto superior direito.
 *
 * «A minha conta» aponta para a página `/conta` que todos os papéis usam. O
 * antigo «Meu perfil» abria um formulário próprio do portal de administração
 * que escrevia nas mesmas tabelas por fora — duas verdades para o mesmo perfil.
 */
export default function ProfileMenu({ user, onAccount, onSettings, onSignOut }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const name = `${user?.firstName || 'Administrador'} ${user?.lastName || ''}`.trim();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Conta de ${name}`}
        className="flex h-10 items-center gap-2 rounded-lg border border-cream-250 bg-white px-1.5 pr-2 shadow-sm transition hover:border-accent dark:border-ink-750 dark:bg-ink-900"
      >
        {user?.avatarUrl ? (
          <img
            width={28}
            height={28}
            src={user.avatarUrl}
            alt=""
            className="h-7 w-7 rounded-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-200 text-xs font-bold text-ink-900">
            {name[0]}
          </span>
        )}
        <span className="hidden max-w-28 truncate text-xs font-semibold text-ink-900 dark:text-white sm:block">
          {name}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-cream-250 bg-white p-1.5 shadow-xl dark:border-ink-750 dark:bg-ink-900"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-ink-900 dark:text-white">{name}</p>
            <p className="truncate text-xs text-muted-strong">{user?.email}</p>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onAccount();
            }}
            className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-xs text-ink-900 hover:bg-cream-200 dark:text-white dark:hover:bg-ink-800"
          >
            <UserRound size={15} aria-hidden="true" />A minha conta
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSettings();
            }}
            className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-xs text-ink-900 hover:bg-cream-200 dark:text-white dark:hover:bg-ink-800"
          >
            <Settings2 size={15} aria-hidden="true" />
            Preferências
          </button>
          <div className="my-1 border-t border-cream-250 dark:border-ink-750" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSignOut();
            }}
            className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-xs text-danger-700 hover:bg-danger-soft dark:text-rose-300 dark:hover:bg-rose-950/40"
          >
            <LogOut size={15} aria-hidden="true" />
            Terminar sessão
          </button>
        </div>
      )}
    </div>
  );
}
