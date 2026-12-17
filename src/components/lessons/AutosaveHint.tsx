import { useEffect, useState } from 'react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { autosaveUrgency, savedLabel, type AutosaveState } from '../../lib/lessons/autosave';

/**
 * «A guardar…», «Guardado há 2 min», «Não foi possível guardar».
 *
 * Enquanto o estado é «guardado» o texto envelhece, por isso o componente
 * obriga-se a si próprio a repintar de meio em meio minuto — senão ficava a
 * dizer «agora mesmo» uma hora depois.
 */
export default function AutosaveHint({ state }: { state: AutosaveState }) {
  const [, setTick] = useState(0);

  const stampedAt = state.status === 'saved' || state.status === 'error' ? state.at : null;

  useEffect(() => {
    if (stampedAt === null) return;
    const id = window.setInterval(() => setTick((tick) => tick + 1), 30_000);
    return () => window.clearInterval(id);
  }, [stampedAt]);

  const label = savedLabel(state, Date.now());
  if (!label) return null;

  return (
    <p
      aria-live={autosaveUrgency(state)}
      className={`m-0 flex items-center gap-1.5 text-2xs ${
        state.status === 'error' ? 'text-danger-700' : 'text-muted-strong'
      }`}
    >
      {state.status === 'saving' ? (
        <Loader2 size={12} className="animate-spin" aria-hidden="true" />
      ) : state.status === 'error' ? (
        <AlertCircle size={12} aria-hidden="true" />
      ) : state.status === 'saved' ? (
        <Check size={12} aria-hidden="true" />
      ) : null}
      {label}
    </p>
  );
}
