import { useReducedMotion } from 'motion/react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { chartStyles, useChartPalette } from './palette';

export interface DonutSlice {
  label: string;
  value: number;
  colorIndex?: number;
}

interface DonutChartProps {
  data: DonutSlice[];
  height?: number;
  /** Texto grande no centro — normalmente a percentagem ou o total. */
  centerValue?: string;
  centerLabel?: string;
}

/**
 * Parte de um todo — «das 12 aulas, quantas é que ele viu?».
 *
 * Usar com poucas fatias (até cinco) e com a lista ao lado, porque a cor sozinha
 * não é informação acessível: quem não distingue ouro de verde continua a ler
 * «Vistas — 8» e «Por ver — 4».
 */
export default function DonutChart({
  data,
  height = 200,
  centerValue,
  centerLabel,
}: DonutChartProps) {
  const palette = useChartPalette();
  const reduceMotion = useReducedMotion();
  const total = data.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Tooltip
            contentStyle={chartStyles.tooltip(palette)}
            formatter={(value: unknown, name: unknown) => [
              `${value} (${total ? Math.round((Number(value) / total) * 100) : 0}%)`,
              String(name),
            ]}
          />
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            innerRadius="62%"
            outerRadius="88%"
            paddingAngle={2}
            stroke="none"
            isAnimationActive={!reduceMotion}
            animationDuration={500}
          >
            {data.map((slice, index) => (
              <Cell
                key={slice.label}
                fill={palette.series[slice.colorIndex ?? index] ?? palette.primary}
              />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      {(centerValue || centerLabel) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && (
            <span className="font-serif text-2xl font-semibold text-ink-900 dark:text-cream-100">
              {centerValue}
            </span>
          )}
          {centerLabel && (
            <span className="mt-0.5 text-2xs text-muted-strong">{centerLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}
