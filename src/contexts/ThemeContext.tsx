import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

/**
 * Tema da aplicação.
 *
 * Regra da casa: **o modo claro é o padrão**, sempre. Não se lê a preferência
 * do sistema — quem chega vê a aplicação clara, e só muda se pedir. Uma
 * academia aberta num salão com luz fria não deve abrir em modo escuro porque
 * o portátil do visitante está configurado assim; a escolha é do produto, e
 * depois é do utilizador.
 *
 * A preferência guarda-se em `localStorage`. O primeiro paint não espera pelo
 * React: `index.html` tem um script que aplica a classe `dark` antes de
 * desenhar, senão a página abria clara e piscava para escura.
 */

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'multiplus_theme';

interface ThemeContextType {
  theme: Theme;
  isDarkMode: boolean;
  toggleTheme: () => void;
  setThemeMode: (mode: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function readStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    // Qualquer valor que não seja 'dark' é claro — incluindo lixo no storage.
    return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    // Storage bloqueado (modo privado, política de cookies): fica claro.
    return 'light';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    // Controles nativos (scroll, inputs, selects) seguem o esquema escolhido.
    document.documentElement.style.colorScheme = theme;

    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Sem storage não há memória entre visitas; o tema continua a funcionar
      // nesta sessão.
    }
  }, [theme]);

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  const setThemeMode = (mode: Theme) => setTheme(mode);

  return (
    <ThemeContext.Provider value={{ theme, isDarkMode: theme === 'dark', toggleTheme, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
