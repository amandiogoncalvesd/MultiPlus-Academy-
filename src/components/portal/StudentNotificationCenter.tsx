import { Bell, CheckCheck, MessageSquare, Award, BookOpen, ClipboardList } from 'lucide-react';
import { supabase } from '../../lib/supabase/client';
import { useToast } from '../ui/Toast';

interface Props {
  notifications: any[];
  setNotifications: (value: any[] | ((previous: any[]) => any[])) => void;
  setActiveTab: (tab: any) => void;
  setCurrentPage: (page: any) => void;
}

const getDestination = (notification: any) => {
  if (notification.link) return notification.link.replace(/^\//, '');
  const type = String(notification.type || '').toLowerCase();
  const text = String(notification.text || '').toLowerCase();
  if (type.includes('certificate') || text.includes('certificado')) return 'certificates';
  if (type.includes('assignment') || text.includes('tarefa')) return 'tasks';
  if (type.includes('message') || text.includes('mensagem')) return 'messages';
  if (type.includes('lesson') || type.includes('enrollment') || text.includes('aula') || text.includes('matriculado')) return 'courses';
  return 'dashboard';
};

const iconFor = (destination: string) =>
  destination === 'certificates' ? (
    <Award size={18} />
  ) : destination === 'tasks' ? (
    <ClipboardList size={18} />
  ) : destination === 'messages' ? (
    <MessageSquare size={18} />
  ) : (
    <BookOpen size={18} />
  );

const formatDateTime = (value?: string) =>
  value ? new Date(value).toLocaleString('pt-AO', { dateStyle: 'short', timeStyle: 'short' }) : 'Agora';

export default function StudentNotificationCenter({ notifications, setNotifications, setActiveTab, setCurrentPage }: Props) {
  const toast = useToast();
  const unread = notifications.filter((item) => !item.read).length;

  const markRead = async (notification: any, open = false) => {
    try {
      if (!notification.read) {
        const { error } = await supabase.from('notifications').update({ read: true }).eq('id', notification.id);
        if (error) throw error;
        setNotifications((previous) =>
          previous.map((item) => (item.id === notification.id ? { ...item, read: true } : item)),
        );
      }
      if (open) {
        const destination = getDestination(notification);
        if (destination === 'messages') setCurrentPage('messages');
        else setActiveTab(destination);
      }
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível atualizar o aviso.');
    }
  };

  const markAll = async () => {
    try {
      const ids = notifications.filter((item) => !item.read).map((item) => item.id);
      if (ids.length) {
        const { error } = await supabase.from('notifications').update({ read: true }).in('id', ids);
        if (error) throw error;
        setNotifications((previous) => previous.map((item) => ({ ...item, read: true })));
      }
      toast.success('Todos os avisos foram marcados como lidos.');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível atualizar os avisos.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 text-left">
      <section className="ledger-panel flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
        <div className="flex gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent dark:text-gold-400" aria-hidden="true">
            <Bell size={20} />
          </span>
          <div>
            <p className="ledger-eyebrow">Avisos</p>
            <h1 className="font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">Notificações</h1>
            <p className="mt-1 text-sm text-muted-strong">
              {unread ? `${unread} ${unread === 1 ? 'aviso por ler' : 'avisos por ler'}.` : 'Está em dia — sem avisos por ler.'}
            </p>
          </div>
        </div>
        <button type="button" onClick={markAll} disabled={!unread} className="ledger-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50">
          <CheckCheck size={16} aria-hidden="true" />
          Marcar todas como lidas
        </button>
      </section>

      <section className="ledger-panel overflow-hidden">
        {notifications.length ? (
          <ul className="divide-y divide-cream-250 dark:divide-ink-750">
            {notifications.map((notification) => {
              const destination = getDestination(notification);
              return (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => markRead(notification, true)}
                    className={`flex min-h-20 w-full gap-4 p-5 text-left transition-colors hover:bg-cream-150 dark:hover:bg-ink-800 ${
                      notification.read ? '' : 'bg-accent/[0.04]'
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        notification.read ? 'bg-cream-150 text-muted-strong dark:bg-ink-950' : 'bg-accent/10 text-accent dark:text-gold-400'
                      }`}
                      aria-hidden="true"
                    >
                      {iconFor(destination)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm ${notification.read ? 'text-body/85 dark:text-cream-200/85' : 'font-semibold text-ink-900 dark:text-cream-100'}`}>
                        {notification.text}
                      </span>
                      <time dateTime={notification.created_at ?? undefined} className="mt-1 block text-2xs tabular text-muted-strong">
                        {formatDateTime(notification.created_at)}
                      </time>
                    </span>
                    {!notification.read && (
                      <span className="self-start rounded bg-accent px-2 py-0.5 text-2xs font-semibold text-white">Nova</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col items-center p-12 text-center">
            <Bell className="text-accent dark:text-gold-400" size={28} aria-hidden="true" />
            <h2 className="mt-3 font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">Sem avisos</h2>
            <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-strong">
              Aulas, tarefas corrigidas e certificados emitidos aparecem aqui assim que acontecerem.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
