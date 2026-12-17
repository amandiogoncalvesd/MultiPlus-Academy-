import type { ReactNode } from 'react';

export interface MetricItem {
  label: string;
  value: string | number;
  /** Uma linha que explica o número. Obrigatória na prática: um número sem
   *  contexto não é informação. */
  detail?: string;
  icon?: ReactNode;
  /** Quando o número abre a página que o explica, o cartão é um botão. */
  onSelect?: () => void;
  /** Só para séries com histórico real. Sem valores medidos, não se mostra. */
  trend?: 'up' | 'down' | 'flat';
}

interface Props {
  metrics: MetricItem[];
  columns?: 2 | 3 | 4;
  /** Nome acessível da região. Sem título visível, só os leitores de ecrã o usam. */
  label?: string;
  className?: string;
}

const TREND_LABEL = { up: 'A subir', down: 'A descer', flat: 'Estável' } as const;
const TREND_COLOR = {
  up: 'text-emerald-700 dark:text-emerald-400',
  down: 'text-danger-700 dark:text-rose-400',
  flat: 'text-muted-strong',
} as const;
const TREND_DOT = { up: 'bg-emerald-500', down: 'bg-rose-500', flat: 'bg-neutral-400' } as const;

/**
 * Os números de topo dos três painéis.
 *
 * Era o mesmo bloco copiado três vezes — o aluno com `ledger-panel p-5`, o
 * professor com o mesmo, o administrador com ícone em caixa. A versão que veio
 * da demonstração dizia «+ Estável» para uma subida e usava hex à mão; esta diz
 * a verdade e não inventa tendências: o `trend` só aparece quando alguém o passa
 * com dados medidos.
 */
export default function DashboardMetrics({ metrics, columns = 4, label = 'Indicadores', className = '' }: Props) {
  const columnClass =
    columns === 2 ? 'sm:grid-cols-2' : columns === 3 ? 'sm:grid-cols-2 xl:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-4';

  return (
    <section aria-label={label} className={`grid gap-4 ${columnClass} ${className}`.trim()}>
      {metrics.map((metric) => {
        const body = (
          <>
            <div className="flex items-start justify-between gap-3">
              <p className="ledger-eyebrow">{metric.label}</p>
              {metric.icon && (
                <span className="rounded-xl border border-cream-250 bg-cream-150 p-2 text-accent dark:border-ink-800 dark:bg-ink-950 dark:text-gold-400">
                  {metric.icon}
                </span>
              )}
            </div>
            <p className="tabular mt-3 font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">
              {metric.value}
            </p>
            {metric.detail && <p className="mt-1 text-sm text-muted-strong">{metric.detail}</p>}
            {metric.trend && (
              <p className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${TREND_COLOR[metric.trend]}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${TREND_DOT[metric.trend]}`} aria-hidden="true" />
                {TREND_LABEL[metric.trend]}
              </p>
            )}
          </>
        );

        return metric.onSelect ? (
          <button
            key={metric.label}
            type="button"
            onClick={metric.onSelect}
            className="ledger-panel p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md"
          >
            {body}
          </button>
        ) : (
          <article key={metric.label} className="ledger-panel p-5">
            {body}
          </article>
        );
      })}
    </section>
  );
}
