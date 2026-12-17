export type StatusType = 'online' | 'typing' | 'offline' | 'away';

interface StatusDotProps {
  status?: StatusType;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  /** Texto que substitui a cor. Sem ele o ponto é decorativo — a informação
   *  tem de estar escrita ao lado, não confiada ao verde. */
  label?: string;
}

const colors: Record<StatusType, string> = {
  online: 'bg-emerald-500',
  typing: 'bg-amber-400 animate-pulse',
  offline: 'bg-neutral-300 dark:bg-neutral-600',
  away: 'bg-amber-300',
};

const sizeMap = { xs: 'h-1.5 w-1.5', sm: 'h-2 w-2', md: 'h-2.5 w-2.5' } as const;

/**
 * Ponto de presença.
 *
 * Antes trazia sempre um `aria-label` num `<span>` sem papel — que os leitores
 * de ecrã ignoram, porque um elemento genérico não aceita nome. Agora, com
 * `label`, é uma imagem com nome; sem `label`, é decorativo e sai da árvore.
 */
export default function StatusDot({ status = 'offline', size = 'sm', className = '', label }: StatusDotProps) {
  const shared = `inline-block rounded-full ${colors[status]} ${sizeMap[size]} ${className}`.trim();

  return label ? (
    <span role="img" aria-label={label} title={label} className={shared} />
  ) : (
    <span aria-hidden="true" className={shared} />
  );
}
