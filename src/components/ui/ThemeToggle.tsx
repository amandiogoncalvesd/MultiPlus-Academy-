import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * Interruptor de tema.
 *
 * Existe um só, usado em todos os sítios — barra pública, menus e painéis.
 * Antes cada painel tinha o seu botão desenhado à mão, com tamanhos e rótulos
 * diferentes; era o mesmo conceito em três versões.
 *
 * O alvo é de 40×40 (44×44 na barra), o ícone diz o que vai acontecer e não o
 * que está: sol quando se está no escuro, lua quando se está no claro. O
 * `aria-pressed` diz o estado real a quem não vê o ícone.
 */

type ThemeToggleTone = 'paper' | 'glass';

interface ThemeToggleProps {
  /**
   * `paper` — superfície clara (ou a própria barra em modo claro).
   * `glass` — sobre fotografia ou superfície escura.
   */
  tone?: ThemeToggleTone;
  className?: string;
}

export function ThemeToggle({ tone = 'paper', className = '' }: ThemeToggleProps) {
  const { isDarkMode, toggleTheme } = useTheme();
  const label = isDarkMode ? 'Activar modo claro' : 'Activar modo escuro';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDarkMode}
      aria-label={label}
      title={label}
      className={`mp-theme-toggle mp-theme-toggle--${tone} ${className}`.trim()}
    >
      {isDarkMode ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}

export default ThemeToggle;
