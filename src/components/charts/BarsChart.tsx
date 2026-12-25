import { useReducedMotion } from 'motion/react';
import { Bar, BarChart as RechartsBarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { chartStyles, useChartPalette } from './palette';

export interface BarSeries {
  key: string;
  label: string;
  colorIndex?: number;
}

interface BarsChartProps {
  data: Record<string, number | string>[];
  series: BarSeries[];
  xKey: string;
  height?: number;
  stacked?: boolean;
  formatValue?: (value: number) => string;
  /** Rótulos do eixo X: números de hora ficam melhor como «08h». */
  formatLabel?: (value: string) => string;
  /** Espaço à esquerda para rótulos longos (nomes de cursos). */
  yWidth?: number;
  layout?: 'horizontal' | 'vertical';
}

/**
 * Comparação entre categorias — horas do dia, dias da semana, cursos.
 *
 * Barras e não uma pizza: comparar comprimentos é exacto, comparar ângulos não.
 * As barras arredondam só a ponta, para que o valor se leia a partir da linha
 * de base e não do centro.
 */
export default function BarsChart({
  data,
  series,
  xKey,
  height = 220,
  stacked = false,
  formatValue = (value) => String(value),
  formatLabel,
  yWidth = 44,
  layout = 'horizontal',
}: BarsChartProps) {
  const palette = useChartPalette();
  const reduceMotion = useReducedMotion();
  const colors = series.map((item) => palette.series[item.colorIndex ?? 0] ?? palette.primary);
  const vertical = layout === 'vertical';

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart
        data={data}
        layout={layout}
        margin={{ top: 6, right: 10, bottom: 0, left: vertical ? 4 : -14 }}
        barCategoryGap="22%"
      >
        <CartesianGrid stroke={palette.grid} strokeDasharray="3 4" vertical={vertical} horizontal={!vertical} />
        {vertical ? (
          <>
            <XAxis
              type="number"
              tick={chartStyles.axis(palette)}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tickFormatter={(value: number) => formatValue(value)}
            />
            <YAxis
              type="category"
              dataKey={xKey}
              tick={chartStyles.axis(palette)}
              tickLine={false}
              axisLine={false}
              width={yWidth}
              tickFormatter={(value: string) => (formatLabel ? formatLabel(value) : value)}
            />
          </>
        ) : (
          <>
            <XAxis
              dataKey={xKey}
              tick={chartStyles.axis(palette)}
              tickLine={false}
              axisLine={{ stroke: palette.grid }}
              interval={0}
              tickFormatter={(value: string) => (formatLabel ? formatLabel(value) : value)}
            />
            <YAxis
              tick={chartStyles.axis(palette)}
              tickLine={false}
              axisLine={false}
              width={yWidth}
              allowDecimals={false}
              tickFormatter={(value: number) => formatValue(value)}
            />
          </>
        )}
        <Tooltip
          cursor={{ fill: palette.grid, fillOpacity: 0.35 }}
          contentStyle={chartStyles.tooltip(palette)}
          labelStyle={{ fontWeight: 600, marginBottom: 2 }}
          formatter={(value: unknown, name: unknown) => {
            const serie = series.find((item) => item.key === String(name));
            return [formatValue(Number(value)), serie?.label ?? String(name)];
          }}
        />
        {series.map((item, index) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            name={item.key}
            stackId={stacked ? 'total' : undefined}
            fill={colors[index]}
            radius={stacked ? 0 : vertical ? [0, 4, 4, 0] : [4, 4, 0, 0]}
            maxBarSize={vertical ? 22 : 34}
            isAnimationActive={!reduceMotion}
            animationDuration={500}
          />
        ))}
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
