interface RankItem {
  label: string;
  value: number;
  /** Detalhe à direita: «4 sessões», «12 páginas». */
  detail?: string;
  onSelect?: () => void;
}

interface RankBarsProps {
  items: RankItem[];
  /** Unidade para a leitura por leitor de ecrã, ex. «sessões». */
  unit: string;
  colorIndex?: number;
  max?: number;
}

/**
 * Classificação em barras — «quem mais entrou», «que páginas são mais vistas».
 *
 * Feito com elementos HTML e não com SVG de propósito: cada linha é conteúdo
 * real (texto seleccionável, foco de teclado, leitor de ecrã), e o comprimento
 * da barra é a única coisa que muda. Com SVG, um leitor de ecrã lê um monte de
 * `<path>`.
 */
export default function RankBars({ items, unit, colorIndex = 0, max }: RankBarsProps) {
  const ceiling = max ?? Math.max(...items.map((item) => item.value), 1);
  const fills = [
    'bg-accent',
    'bg-ink-700',
    'bg-emerald-600',
    'bg-gold-600',
    'bg-violet-600',
  ];
  const fill = fills[colorIndex % fills.length];

  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const percent = ceiling > 0 ? Math.round((item.value / ceiling) * 100) : 0;
        const content = (
          <>
            <span className="min-w-0 flex-1 text-sm text-ink-900 dark:text-cream-100">
              <span className="block truncate">{item.label}</span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-cream-150 dark:bg-ink-800">
                <span
                  className={`block h-full rounded-full ${fill}`}
                  style={{ width: `${Math.max(percent, item.value > 0 ? 4 : 0)}%` }}
                />
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-mono text-xs font-bold text-ink-900 dark:text-cream-100">
                {item.value}
              </span>
              <span className="block text-2xs text-muted-strong">{item.detail ?? unit}</span>
            </span>
          </>
        );

        return (
          <li key={item.label}>
            {item.onSelect ? (
              <button
                type="button"
                onClick={item.onSelect}
                className="flex w-full items-center gap-3 rounded-lg px-1 py-1 text-left hover:bg-cream-150 dark:hover:bg-ink-800"
                aria-label={`${item.label}: ${item.value} ${unit}. Abrir ficha.`}
              >
                {content}
              </button>
            ) : (
              <div
                className="flex items-center gap-3 px-1 py-1"
                aria-label={`${item.label}: ${item.value} ${unit}`}
              >
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
