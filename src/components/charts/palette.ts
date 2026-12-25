import { useTheme } from '../../contexts/ThemeContext';

/**
 * Cores dos gráficos.
 *
 * Não são decorativas: cada par foi escolhido para continuar legível nos dois
 * temas. O ouro do sistema (`#A16207`) tem 4,9:1 sobre papel branco — bom para
 * texto e para traço — mas sobre o navy do modo escuro desaparece; aí o traço
 * passa a `#D9B368`. As séries secundárias usam azul-acinzentado e não uma
 * terceira cor quente, para que «sessões» e «páginas» se distingam também em
 * ecrãs com pouca saturação.
 */
export interface ChartPalette {
  primary: string;
  secondary: string;
  tertiary: string;
  positive: string;
  negative: string;
  grid: string;
  axis: string;
  tooltipBg: string;
  tooltipText: string;
  series: string[];
}

const LIGHT: ChartPalette = {
  primary: '#A16207',
  secondary: '#2C3B5A',
  tertiary: '#BB8533',
  positive: '#047857',
  negative: '#B91C1C',
  grid: '#E7E2D9',
  axis: '#6F6A64',
  tooltipBg: '#FFFFFF',
  tooltipText: '#101827',
  series: ['#A16207', '#2C3B5A', '#047857', '#BB8533', '#7C3AED', '#B91C1C'],
};

const DARK: ChartPalette = {
  primary: '#D9B368',
  secondary: '#8FA3C8',
  tertiary: '#CA8A04',
  positive: '#34D399',
  negative: '#F87171',
  grid: '#27334B',
  axis: '#B9B3AA',
  tooltipBg: '#131C2C',
  tooltipText: '#FFFFFF',
  series: ['#D9B368', '#8FA3C8', '#34D399', '#EBD7AC', '#C4B5FD', '#F87171'],
};

export function useChartPalette(): ChartPalette {
  const { isDarkMode } = useTheme();
  return isDarkMode ? DARK : LIGHT;
}

export const chartStyles = {
  tooltip: (palette: ChartPalette) => ({
    backgroundColor: palette.tooltipBg,
    border: `1px solid ${palette.grid}`,
    borderRadius: 12,
    padding: '8px 10px',
    color: palette.tooltipText,
    fontSize: 12,
    boxShadow: '0 10px 30px rgba(10, 17, 28, 0.16)',
  }),
  axis: (palette: ChartPalette) => ({
    fill: palette.axis,
    fontSize: 11,
    fontFamily: 'inherit',
  }),
};
