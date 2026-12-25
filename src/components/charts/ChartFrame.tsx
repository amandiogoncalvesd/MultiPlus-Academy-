import { ReactNode, useId, useState } from 'react';
import { ChevronDown, Table2 } from 'lucide-react';
import { Skeleton } from '../ui/States';

interface ChartFrameProps {
  title: string;
  subtitle?: string;
  /** Resumo em uma frase do que o gráfico mostra — é o texto que um leitor de ecrã ouve. */
  summary?: string;
  /** Legenda das séries, quando há mais de uma. */
  legend?: { label: string; color: string }[];
  /** Números por baixo do desenho: a mesma informação sem depender de cor. */
  table?: { columns: string[]; rows: (string | number)[][] };
  actions?: ReactNode;
  loading?: boolean;
  /** Sem dados não se desenha um eixo vazio: diz-se porquê. */
  empty?: { message: string; hint?: string };
  height?: number;
  className?: string;
  /**
   * Nível do título. O padrão é `h2` porque a moldura vive directamente sob o
   * `h1` da página; dentro de uma ficha com secções `h3`, passa-se 3 para não
   * saltar degraus (o `heading-order` do axe reprova precisamente isso).
   */
  headingLevel?: 2 | 3;
  children: ReactNode;
}

/**
 * A moldura de todos os gráficos do painel.
 *
 * Existe por três razões concretas:
 *
 *  1. **Um gráfico não é uma imagem decorativa.** Tem título, uma frase que o
 *     descreve e — em «Ver os números» — uma tabela com os mesmos dados, para
 *     quem usa leitor de ecrã, zoom alto ou simplesmente prefere ler valores.
 *  2. **Vazio é um estado, não um zero.** Um eixo com linhas a zero parece
 *     «ninguém usa a academia» quando na verdade pode ser «ainda não há
 *     registos». A mensagem distingue os dois casos.
 *  3. **Altura fixa.** Sem ela, o gráfico salta quando os dados chegam e o
 *     utilizador perde o sítio onde estava a ler.
 */
export default function ChartFrame({
  title,
  subtitle,
  summary,
  legend,
  table,
  actions,
  loading = false,
  empty,
  height = 220,
  className = '',
  headingLevel = 2,
  children,
}: ChartFrameProps) {
  const tableId = useId();
  const [showTable, setShowTable] = useState(false);
  const Heading = `h${headingLevel}` as 'h2' | 'h3';

  return (
    <section
      className={`ledger-panel flex min-w-0 flex-col p-5 ${className}`}
      aria-label={title}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Heading className="font-serif text-base font-semibold text-ink-900 dark:text-cream-100">
            {title}
          </Heading>
          {subtitle && <p className="mt-0.5 text-xs text-muted-strong">{subtitle}</p>}
        </div>
        {actions}
      </div>

      {legend && legend.length > 1 && (
        <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5 text-2xs text-muted-strong">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 min-w-0 flex-1" style={{ minHeight: height }}>
        {loading ? (
          <Skeleton className="h-full w-full rounded-xl" />
        ) : empty ? (
          <div
            className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-cream-250 px-4 py-6 text-center dark:border-ink-750"
            style={{ minHeight: height }}
          >
            <p className="text-sm font-semibold text-ink-900 dark:text-cream-100">
              {empty.message}
            </p>
            {empty.hint && (
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-strong">
                {empty.hint}
              </p>
            )}
          </div>
        ) : (
          <>
            {summary && <p className="sr-only">{summary}</p>}
            <div aria-hidden={summary ? true : undefined} style={{ height }}>
              {children}
            </div>
          </>
        )}
      </div>

      {table && !empty && !loading && (
        <div className="mt-3 border-t border-cream-250 pt-2 dark:border-ink-750">
          <button
            type="button"
            onClick={() => setShowTable((value) => !value)}
            aria-expanded={showTable}
            aria-controls={tableId}
            className="inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-2xs font-semibold text-accent hover:underline dark:text-gold-400"
          >
            <Table2 size={13} aria-hidden="true" />
            {showTable ? 'Esconder os números' : 'Ver os números'}
            <ChevronDown
              size={12}
              aria-hidden="true"
              className={`transition-transform ${showTable ? 'rotate-180' : ''}`}
            />
          </button>
          {showTable && (
            <div id={tableId} className="mt-2 max-h-56 overflow-auto">
              <table className="w-full text-left text-2xs">
                <caption className="sr-only">{`Números de ${title}`}</caption>
                <thead>
                  <tr className="text-muted-strong">
                    {table.columns.map((column) => (
                      <th key={column} scope="col" className="py-1 pr-3 font-semibold">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, index) => (
                    <tr key={index} className="border-t border-cream-250 dark:border-ink-750">
                      {row.map((cell, cellIndex) => (
                        <td
                          key={cellIndex}
                          className="py-1 pr-3 text-ink-900 dark:text-cream-100"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
