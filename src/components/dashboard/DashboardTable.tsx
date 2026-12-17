import { ReactNode, useMemo, useState } from 'react';

export interface TableColumn<T = any> {
  key: string;
  label: string;
  width?: string;
  render?: (row: T, index: number) => ReactNode;
  align?: 'left' | 'center' | 'right';
}

export interface DashboardTableProps<T = any> {
  columns: TableColumn<T>[];
  data: T[];
  title?: ReactNode;
  subtitle?: string;
  /**
   * A barra da própria página — pesquisa, filtros, contagens. Entra no cabeçalho
   * do cartão: a tabela não inventa uma segunda caixa de pesquisa por cima da
   * que a página já tem.
   */
  toolbar?: ReactNode;
  emptyMessage?: string;
  /** Uma linha que diz por onde começar quando não há nada para mostrar. */
  emptyHint?: string;
  /** O que fazer a seguir — «Limpar filtros», «Criar a primeira conta». */
  emptyAction?: ReactNode;
  className?: string;
  /** Largura mínima da tabela antes de rolar dentro do cartão. */
  minWidth?: string;
  /**
   * Abaixo deste ponto de quebra a tabela dá lugar a cartões (`renderCard`).
   * As páginas da administração escondem a tabela em ecrã pequeno; sem isto, o
   * telemóvel ficava sem lista.
   */
  stackBelow?: 'md' | 'lg' | 'xl';
  renderCard?: (row: T, index: number) => ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Nome acessível da região. Sem título visível, só os leitores de ecrã o usam. */
  label?: string;
}

const STACK = {
  md: { table: 'hidden md:block', cards: 'md:hidden' },
  lg: { table: 'hidden lg:block', cards: 'lg:hidden' },
  xl: { table: 'hidden xl:block', cards: 'xl:hidden' },
} as const;

/**
 * A tabela dos três painéis.
 *
 * Uma tabela de administração não é só linhas e colunas: tem filtros acima, uma
 * versão em cartões para o telemóvel e um estado vazio que diz o que fazer a
 * seguir. As duas páginas da administração faziam isso cada uma à sua maneira —
 * e a de candidaturas abria a ficha com `onClick` na linha, um atalho que não
 * tem equivalente de teclado. Aqui a linha não é clicável: quem abre a ficha é
 * um botão, e o cartão de telemóvel é um `<div>` com botões dentro, não um
 * `<button>` com um `<select>` lá dentro.
 */
export default function DashboardTable<T = any>({
  columns,
  data,
  title,
  subtitle,
  toolbar,
  emptyMessage = 'Sem registos para mostrar.',
  emptyHint,
  emptyAction,
  className = '',
  minWidth = '640px',
  stackBelow,
  renderCard,
  searchable = false,
  searchPlaceholder = 'Pesquisar…',
  label,
}: DashboardTableProps<T>) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return data;
    const term = query.toLowerCase();
    return data.filter((row: any) =>
      columns.some((column) => {
        const value = row[column.key];
        const text = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
        return text.toLowerCase().includes(term);
      }),
    );
  }, [data, query, columns, searchable]);

  const stack = stackBelow ? STACK[stackBelow] : null;
  const tableClass = stack ? stack.table : '';
  const cardsClass = stack ? stack.cards : '';
  const hasHeader = Boolean(title || subtitle || searchable || toolbar);

  return (
    <section
      className={`ledger-panel overflow-hidden ${className}`.trim()}
      aria-label={label ?? (typeof title === 'string' ? title : 'Tabela')}
    >
      {hasHeader && (
        <div className="space-y-3 border-b border-cream-250 p-4 dark:border-ink-750">
          {(title || subtitle) && (
            <div>
              {title && (
                <h3 className="font-serif text-lg font-semibold text-ink-900 dark:text-cream-100">{title}</h3>
              )}
              {subtitle && <p className="mt-0.5 text-sm text-muted-strong">{subtitle}</p>}
            </div>
          )}

          {searchable && (
            <label className="relative block">
              <span className="sr-only">{searchPlaceholder}</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                className="ledger-input"
              />
            </label>
          )}

          {toolbar}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-sm font-semibold text-ink-900 dark:text-cream-100">{emptyMessage}</p>
          {emptyHint && <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-strong">{emptyHint}</p>}
          {emptyAction && <div className="mt-4">{emptyAction}</div>}
        </div>
      ) : (
        <>
          <div className={`overflow-x-auto ${tableClass}`.trim()}>
            <table className="w-full text-xs" style={{ minWidth }}>
              <thead className="bg-cream-150 text-muted-strong dark:bg-ink-950">
                <tr className="border-b border-cream-250 dark:border-ink-750">
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className={`ledger-eyebrow px-4 py-3.5 ${
                        column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                      style={column.width ? { width: column.width } : undefined}
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-250 dark:divide-ink-750">
                {filtered.map((row, index) => (
                  <tr
                    key={(row as any)?.id ?? index}
                    className="transition-colors hover:bg-cream-150 dark:hover:bg-ink-950"
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={`px-4 py-3.5 text-sm text-ink-900 dark:text-cream-100 ${
                          column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : ''
                        }`.trim()}
                      >
                        {column.render ? (
                          column.render(row, index)
                        ) : (
                          <span className="block max-w-[240px] truncate">{String((row as any)[column.key] ?? '')}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {renderCard && (
            <div className={`space-y-2 p-3 ${cardsClass}`.trim()}>
              {filtered.map((row, index) => (
                <div key={(row as any)?.id ?? index}>{renderCard(row, index)}</div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
