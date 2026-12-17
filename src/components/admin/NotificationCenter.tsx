import { Bell, CheckCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase/client';
import { useToast } from '../ui/Toast';

interface Notification {
  id: string;
  text: string;
  created_at: string;
  read: boolean;
}

interface Props {
  notifications: Notification[];
  onNotificationsChange: (items: Notification[]) => void;
}

const dateFormatter = new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'short' });

/** Avisos do próprio administrador. Marcar como lido é a única acção. */
export default function NotificationCenter({ notifications, onNotificationsChange }: Props) {
  const toast = useToast();
  const unread = notifications.filter((item) => !item.read).length;

  const markAllRead = async () => {
    try {
      const ids = notifications.filter((item) => !item.read).map((item) => item.id);
      if (ids.length) {
        const { error } = await supabase.from('notifications').update({ read: true }).in('id', ids);
        if (error) throw error;
        onNotificationsChange(notifications.map((item) => ({ ...item, read: true })));
      }
      toast.success('Avisos marcados como lidos.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível marcar os avisos.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 text-left">
      <section className="ledger-panel flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div className="flex gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cream-150 text-accent dark:bg-ink-800 dark:text-gold-400">
            <Bell size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="ledger-eyebrow">Avisos</p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-ink-900 dark:text-white">
              O que chegou
            </h1>
            <p className="mt-1 text-sm text-muted-strong">
              {unread ? `${unread} aviso(s) por ler.` : 'Está tudo lido.'}
            </p>
          </div>
        </div>
        <button
          onClick={markAllRead}
          disabled={!unread}
          className="ledger-secondary inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <CheckCheck size={16} aria-hidden="true" />
          Marcar todos como lidos
        </button>
      </section>

      <section className="ledger-panel overflow-hidden">
        {notifications.length ? (
          <ul className="divide-y divide-cream-250 dark:divide-ink-750">
            {notifications.map((item) => (
              <li key={item.id} className={`flex gap-3 p-5 ${item.read ? '' : 'bg-accent/[.035]'}`}>
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read ? 'bg-cream-250 dark:bg-ink-700' : 'bg-accent dark:bg-gold-400'}`}
                />
                <div className="min-w-0">
                  <p className="text-sm text-ink-900 dark:text-white">{item.text}</p>
                  <time className="mt-1 block font-mono text-xs text-muted-strong">
                    {item.created_at ? dateFormatter.format(new Date(item.created_at)) : 'Agora'}
                  </time>
                </div>
                {!item.read && (
                  <span className="ml-auto h-fit rounded-lg bg-cream-150 px-2 py-1 font-mono text-2xs font-bold text-accent dark:bg-ink-800 dark:text-gold-400">
                    Novo
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-12 text-center">
            <Bell className="mx-auto text-accent dark:text-gold-400" aria-hidden="true" />
            <p className="mt-3 text-sm text-muted-strong">
              Nenhum aviso. Quando houver, aparece aqui.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
