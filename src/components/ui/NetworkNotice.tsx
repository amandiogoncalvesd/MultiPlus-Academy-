import { useEffect, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';

/**
 * Aviso de ligação.
 *
 * A aplicação não pode fingir que está tudo bem quando o dispositivo está sem
 * rede: um botão que não responde e um ecrã parado parecem bugs. Este aviso
 * aparece em cima, diz o que se passa e desaparece sozinho quando a ligação
 * volta — sem interromper nada do que já está aberto.
 */
export default function NetworkNotice() {
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [recovered, setRecovered] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const onOffline = () => {
      setOnline(false);
      setRecovered(false);
    };
    const onOnline = () => {
      setOnline(true);
      setRecovered(true);
      window.setTimeout(() => setRecovered(false), 4000);
    };

    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (online && !recovered) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 px-4 py-2 text-center text-xs font-medium shadow-sm ${
        online ? 'bg-emerald-700 text-white' : 'bg-amber-100 text-amber-950'
      }`}
    >
      {online ? (
        <>
          <Wifi size={14} aria-hidden="true" />
          Ligação restabelecida. Pode continuar.
        </>
      ) : (
        <>
          <WifiOff size={14} aria-hidden="true" />
          Sem ligação à internet. O que já está aberto continua visível; enviar e guardar volta a
          funcionar quando a rede voltar.
        </>
      )}
    </div>
  );
}
