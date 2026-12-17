import { useTheme } from '../../contexts/ThemeContext';

/**
 * Escolha de tema, um só componente.
 *
 * A administração tinha dois botões, o professor tinha uma caixa de selecção e o
 * aluno um interruptor na barra superior. O mesmo `ThemeProvider` atrás de três
 * desenhos diferentes. O claro é o padrão e continua a não se ler do sistema.
 */
export default function ThemeChoice({ className = '' }: { className?: string }) {
  const { isDarkMode, setThemeMode } = useTheme();

  return (
    <div className={className}>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setThemeMode('light')}
          aria-pressed={!isDarkMode}
          className={isDarkMode ? 'ledger-secondary' : 'ledger-primary'}
        >
          Claro
        </button>
        <button
          type="button"
          onClick={() => setThemeMode('dark')}
          aria-pressed={isDarkMode}
          className={isDarkMode ? 'ledger-primary' : 'ledger-secondary'}
        >
          Escuro
        </button>
      </div>
      <p className="mt-3 text-sm text-muted-strong">
        A escolha guarda-se neste dispositivo e vale para todo o produto, não só para este painel.
      </p>
    </div>
  );
}
