import { useEffect, useState } from 'react';
import { ClipboardList, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase/client';
import { ErrorState } from '../ui/States';

/** Uma linha de `audit_logs`, tal como o painel a mostra. */
interface AuditEntry {
  id: string;
  action: string;
  entity_type: string | null;
  created_at: string;
  actor: { nome_completo: string | null; email: string | null } | null;
}

const ACTION_LABEL: Record<string, string> = {
  USER_CREATED: 'Conta criada',
  USER_STATUS_UPDATED: 'Estado da conta alterado',
  USER_DELETED: 'Conta apagada',
  INSTITUTION_SETTINGS_UPDATED: 'Configuração institucional alterada',
  CERTIFICATE_ISSUED: 'Certificado emitido',
  APPLICATION_UPDATED: 'Candidatura tratada',
};

const dateFormatter = new Intl.DateTimeFormat('pt-PT', { dateStyle: 'short', timeStyle: 'short' });

/**
 * Registo do que os serviços autorizados fizeram.
 *
 * Antes: se a leitura falhasse, a lista ficava vazia e o ecrã dizia «Ainda não há
 * eventos» — indistinguível de uma academia sem história. O erro passou a ser
 * mostrado, com nova tentativa.
 */
export default function AdminAuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  const load = async () => {
    setStatus('loading');
    const { data, error: readError } = await supabase
      .from('audit_logs')
      .select('id, action, entity_type, created_at, actor:users(nome_completo, email)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (readError) {
      setError(readError.message);
      setStatus('error');
      return;
    }
    // O PostgREST devolve a relação to-one como objecto, mas sem tipos gerados o
    // cliente infere um array. Aceitamos as duas formas em vez de forçar um cast.
    setEntries(
      (data ?? []).map((row: Record<string, unknown>) => {
        const actor = Array.isArray(row.actor) ? row.actor[0] : row.actor;
        return {
          id: String(row.id),
          action: String(row.action),
          entity_type: (row.entity_type as string | null) ?? null,
          created_at: String(row.created_at),
          actor: (actor as AuditEntry['actor']) ?? null,
        };
      }),
    );
    setStatus('ready');
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="admin-ledger space-y-6 text-left">
      <section className="ledger-panel p-6 sm:p-8">
        <div className="flex gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cream-150 text-accent dark:bg-ink-800 dark:text-gold-400">
            <ClipboardList size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="ledger-eyebrow">Rastreabilidade</p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-ink-900 dark:text-white">
              Histórico
            </h1>
            <p className="mt-2 max-w-prose text-sm text-muted-strong">
              As últimas 100 operações registadas. Escrito pelo sistema; ninguém o edita a partir
              daqui.
            </p>
          </div>
        </div>
      </section>

      {status === 'error' ? (
        <ErrorState
          title="Não foi possível ler o histórico"
          description={error}
          onRetry={() => void load()}
        />
      ) : (
        <section className="ledger-panel overflow-hidden">
          {status === 'loading' ? (
            <div className="flex min-h-52 items-center justify-center gap-2 text-sm text-muted-strong">
              <Loader2
                className="animate-spin text-accent dark:text-gold-400"
                size={20}
                aria-hidden="true"
              />
              A carregar eventos…
            </div>
          ) : (
            <ul className="divide-y divide-cream-250 dark:divide-ink-750">
              {entries.map((entry) => (
                <li key={entry.id} className="grid gap-2 p-5 sm:grid-cols-[1fr_auto]">
                  <div>
                    <p className="text-sm font-semibold text-ink-900 dark:text-white">
                      {ACTION_LABEL[entry.action] ?? entry.action}
                    </p>
                    <p className="mt-1 font-mono text-2xs text-muted-strong">
                      {entry.entity_type ?? 'sem entidade'}
                    </p>
                    <p className="mt-1 text-sm text-muted-strong">
                      {entry.actor?.nome_completo || entry.actor?.email || 'Sistema'}
                    </p>
                  </div>
                  <time className="font-mono text-xs text-muted-strong">
                    {dateFormatter.format(new Date(entry.created_at))}
                  </time>
                </li>
              ))}
              {!entries.length && (
                <li className="p-12 text-center text-sm text-muted-strong">
                  Ainda não há operações registadas. A primeira conta criada aparece aqui.
                </li>
              )}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
