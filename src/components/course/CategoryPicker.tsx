import { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { categoryService, type CourseCategory } from '../../services/supabase/categoryService';
import { useToast } from '../ui/Toast';

/**
 * Seletor de categoria de curso — com criação à vista.
 *
 * As categorias são dados partilhados: quem cria uma nova fica com ela
 * disponível para os outros professores e para o site. Antes disto eram três
 * opções escritas no código do formulário, sem relação com os cursos que a
 * academia dá.
 */
interface CategoryPickerProps {
  value: string;
  onChange: (name: string) => void;
  id?: string;
  disabled?: boolean;
  /** Deixa cada formulário manter o seu desenho de campo. */
  inputClassName?: string;
}

const DEFAULT_INPUT =
  'w-full rounded-xl border border-gray-200 bg-cream-200 p-2.5 text-xs text-body focus:border-gold-600 dark:border-ink-800 dark:bg-ink-900 dark:text-cream-100';

export default function CategoryPicker({
  value,
  onChange,
  id,
  disabled = false,
  inputClassName = DEFAULT_INPUT,
}: CategoryPickerProps) {
  const toast = useToast();
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    categoryService
      .list()
      .then((rows) => {
        if (!active) return;
        setCategories(rows);
        // Sem categorias nenhumas, a primeira é a tarefa: abre-se o campo.
        if (rows.length === 0) setCreating(true);
      })
      .catch(() => {
        if (active) setCategories([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const known = categories.map((category) => category.name);
  // Um curso pode ter uma categoria que já saiu da lista: mostra-se na mesma,
  // em vez de o campo aparecer vazio e a pessoa escolher outra sem querer.
  const orphan = value && !known.includes(value);

  const create = async () => {
    setError(null);
    setBusy(true);
    try {
      const created = await categoryService.create(draft, known);
      setCategories((previous) => [...previous, created]);
      onChange(created.name);
      setDraft('');
      setCreating(false);
      toast.success(`Categoria «${created.name}» criada. Fica disponível para os outros professores.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar a categoria.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="text-xs text-muted-strong">A carregar categorias…</p>;
  }

  return (
    <div className="space-y-2">
      {!creating && (
        <div className="flex items-center gap-2">
          <select
            id={id}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={disabled}
            className={inputClassName}
          >
            <option value="">Escolher categoria</option>
            {orphan && <option value={value}>{value}</option>}
            {categories.map((category) => (
              <option key={category.id} value={category.name}>
                {category.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setCreating(true)}
            disabled={disabled}
            className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl border border-cream-250 px-2.5 text-2xs font-semibold text-accent hover:border-accent disabled:opacity-50 dark:border-ink-800"
          >
            <Plus size={13} aria-hidden="true" />
            Nova
          </button>
        </div>
      )}

      {creating && (
        <div className="space-y-2 rounded-xl border border-cream-250 p-3 dark:border-ink-800">
          <p className="text-2xs text-muted-strong">
            {categories.length === 0
              ? 'Ainda não há categorias. Crie a primeira — fica disponível para toda a academia.'
              : 'A categoria nova fica disponível para os outros professores.'}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void create();
                }
              }}
              maxLength={60}
              placeholder="Ex.: Inglês para negócios"
              aria-label="Nome da nova categoria"
              className={inputClassName}
            />
            <button
              type="button"
              onClick={() => void create()}
              disabled={busy || !draft.trim()}
              className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl bg-ink-900 px-3 text-2xs font-bold text-cream-100 hover:bg-gold-600 hover:text-ink-900 disabled:opacity-50 dark:bg-gold-600 dark:text-ink-900"
            >
              <Check size={13} aria-hidden="true" />
              {busy ? 'A criar…' : 'Criar'}
            </button>
            {categories.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setDraft('');
                  setError(null);
                }}
                className="inline-flex min-h-9 items-center rounded-xl px-2 text-2xs text-muted-strong hover:text-ink-900 dark:hover:text-cream-100"
                aria-label="Cancelar nova categoria"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="text-2xs font-semibold text-danger-700">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
