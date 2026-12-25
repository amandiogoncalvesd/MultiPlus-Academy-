import { useReducedMotion } from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { chartStyles, useChartPalette } from './palette';

export interface TrendSeries {
  key: string;
  label: string;
  /** Índice na paleta; a primeira série é sempre o ouro da casa. */
  colorIndex?: number;
}

interface TrendChartProps {
  data: Record<string, number | string>[];
  series: TrendSeries[];
  /** Campo com o rótulo do eixo X. */
  xKey: string;
  height?: number;
  /** Formata o valor na dica e no eixo Y («12», «3 h»). */
  formatValue?: (value: number) => string;
}

/**
 * Evolução no tempo — o gráfico que responde a «quando é que ele acedeu?».
 *
 * Área e não linha: entre dois dias, o que interessa é o volume debaixo da
 * curva, não a forma exacta do traço. O eixo Y começa em zero (mentir sobre a
 * origem é a forma mais comum de fazer um gráfico parecer dramático), e a dica
 * mostra o valor exacto porque a leitura aproximada de uma área é má.
 */
export default function TrendChart({
  data,
  series,
  xKey,
  height = 220,
  formatValue = (value) => String(value),
}: TrendChartProps) {
  const palette = useChartPalette();
  const reduceMotion = useReducedMotion();
  const colors = series.map((item) => palette.series[item.colorIndex ?? 0] ?? palette.primary);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -14 }}>
        <defs>
          {series.map((item, index) => (
            <linearGradient
              key={item.key}
              id={`trend-${item.key}-${index}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={colors[index]} stopOpacity={0.28} />
              <stop offset="100%" stopColor={colors[index]} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid stroke={palette.grid} strokeDasharray="3 4" vertical={false} />
        <XAxis
          dataKey={xKey}
          tick={chartStyles.axis(palette)}
          tickLine={false}
          axisLine={{ stroke: palette.grid }}
          interval="preserveStartEnd"
          minTickGap={24}
        />
        <YAxis
          tick={chartStyles.axis(palette)}
          tickLine={false}
          axisLine={false}
          width={44}
          allowDecimals={false}
          tickFormatter={(value: number) => formatValue(value)}
        />
        <Tooltip
          cursor={{ stroke: palette.grid, strokeWidth: 1 }}
          contentStyle={chartStyles.tooltip(palette)}
          labelStyle={{ fontWeight: 600, marginBottom: 2 }}
          formatter={(value: unknown, name: unknown) => {
            const serie = series.find((item) => item.key === String(name));
            return [formatValue(Number(value)), serie?.label ?? String(name)];
          }}
        />
        {series.map((item, index) => (
          <Area
            key={item.key}
            type="monotone"
            dataKey={item.key}
            name={item.key}
            stroke={colors[index]}
            strokeWidth={2}
            fill={`url(#trend-${item.key}-${index})`}
            isAnimationActive={!reduceMotion}
            animationDuration={500}
            dot={false}
            activeDot={{ r: 3.5, strokeWidth: 0 }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}
