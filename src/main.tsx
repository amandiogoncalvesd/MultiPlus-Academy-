import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './components/auth/AuthProvider';
import { ToastProvider } from './components/ui/Toast';
import { ThemeProvider } from './contexts/ThemeContext';
import ErrorBoundary from './components/ErrorBoundary';
import NetworkNotice from './components/ui/NetworkNotice';
import { MotionConfig } from 'motion/react';
import './index.css';
import { FADE_OUT_MS, remainingSplashTime } from './lib/splashTiming';

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => undefined));
}

/**
 * Tira o splash estático do index.html.
 *
 * Não é removido assim que o React monta: numa ligação rápida isso acontecia
 * em poucos milissegundos e o utilizador nunca chegava a ver o carregamento.
 * Espera-se o que falta do tempo mínimo (contado a partir do início da
 * navegação) e só depois se faz o fade de saída.
 */
function dismissBootSplash() {
  const splash = document.getElementById('mp-boot');
  if (!splash) return;

  window.setTimeout(() => {
    splash.classList.add('mp-boot--leaving');
    window.setTimeout(() => splash.remove(), FADE_OUT_MS);
  }, remainingSplashTime());
}

// Se o utilizador prefere menos movimento, o fade não traz nada: sai directo.
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReducedMotion) document.getElementById('mp-boot')?.classList.add('mp-boot--still');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <ThemeProvider>
            <ErrorBoundary>
              <NetworkNotice />
              <App />
            </ErrorBoundary>
          </ThemeProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  </StrictMode>,
);

// O React já desenhou a app por baixo do splash; agora cumpre-se o tempo mínimo.
dismissBootSplash();
