import { FormEvent, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { supabase } from '../../lib/supabase/client';
import { useToast } from '../ui/Toast';

interface Props {
  isDarkMode: boolean;
  onThemeMode: (mode: 'light' | 'dark') => void;
}

/**
 * Informação institucional e tema.
 *
 * A gravação passa pela função `admin-settings`, que confirma o papel no servidor
 * e escreve no histórico de auditoria — a página não escreve na tabela.
 */
export default function AdminSettingsPage({ isDarkMode, onThemeMode }: Props) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('institution_settings')
      .select('nome, dominio, contacto')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) toast.error('Não foi possível ler a configuração institucional.');
        setName(data?.nome ?? '');
        setDomain(data?.dominio ?? '');
        setPhone(data?.contacto ?? '');
        setLoading(false);
      });
  }, [toast]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-settings', {
        body: { action: 'update-institution', name, domain, phone },
      });
      if (error || data?.error)
        throw new Error(error?.message || data?.error || 'A gravação falhou.');
      toast.success('Configuração institucional guardada.');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Não foi possível guardar a configuração.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 text-left">
      <section className="ledger-panel p-6 sm:p-8">
        <p className="ledger-eyebrow">Instituição</p>
        <h1 className="mt-3 font-serif text-2xl font-semibold text-ink-900 dark:text-white">
          Configurações
        </h1>
        <p className="mt-2 max-w-prose text-sm text-muted-strong">
          O nome que aparece nos canais e nos documentos oficiais.
        </p>

        <form onSubmit={save} className="mt-7 grid gap-5 sm:grid-cols-2">
          <label className="text-xs font-semibold text-ink-900 dark:text-white sm:col-span-2">
            Nome institucional
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              disabled={loading}
              placeholder="MultiPlus Academy"
              className="ledger-input mt-2"
            />
          </label>
          <label className="text-xs font-semibold text-ink-900 dark:text-white">
            Domínio
            <input
              value={domain}
              onChange={(event) => setDomain(event.target.value)}
              disabled={loading}
              placeholder="multiplus.ao"
              className="ledger-input mt-2"
            />
          </label>
          <label className="text-xs font-semibold text-ink-900 dark:text-white">
            Contacto
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              disabled={loading}
              placeholder="+244 9xx xxx xxx"
              className="ledger-input mt-2"
            />
          </label>
          <div className="flex justify-end sm:col-span-2">
            <button
              disabled={saving || loading}
              className="ledger-primary inline-flex items-center gap-2"
            >
              <Save size={15} aria-hidden="true" />
              {saving ? 'A guardar…' : 'Guardar instituição'}
            </button>
          </div>
        </form>
      </section>

      <section className="ledger-panel p-6 sm:p-8">
        <p className="ledger-eyebrow">Interface</p>
        <h2 className="mt-3 font-serif text-xl font-semibold text-ink-900 dark:text-white">
          Tema do painel
        </h2>
        <p className="mt-2 text-sm text-muted-strong">
          Vale para todo o produto, não só para a administração.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => onThemeMode('light')}
            aria-pressed={!isDarkMode}
            className={isDarkMode ? 'ledger-secondary' : 'ledger-primary'}
          >
            Claro
          </button>
          <button
            type="button"
            onClick={() => onThemeMode('dark')}
            aria-pressed={isDarkMode}
            className={isDarkMode ? 'ledger-primary' : 'ledger-secondary'}
          >
            Escuro
          </button>
        </div>
      </section>
    </div>
  );
}
