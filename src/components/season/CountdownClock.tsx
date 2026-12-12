import { useEffect, useState } from 'react';
import { countdownToChristmas, type Countdown } from './useChristmas';

/**
 * Contagem até ao dia de Natal.
 *
 * O primeiro valor é calculado já no `useState` inicial, não num efeito: assim
 * a página não aparece com zeros a piscar antes de se corrigir. O intervalo
 * só corre enquanto o separador está visível — uma contagem que ninguém vê
 * não tem por que consumir um `setInterval`.
 *
 * Sem palavras inventadas: os rótulos são as unidades (dias, horas, min,
 * seg). O que a linha diz está nas palavras do utilizador, não na contagem.
 */
export default function CountdownClock() {
  const [left, setLeft] = useState<Countdown>(() => countdownToChristmas());

  useEffect(() => {
    const tick = () => setLeft(countdownToChristmas());

    // Alinha o primeiro tique com a viragem do segundo, para o dígito não
    // saltar a meio do segundo seguinte.
    const toNextSecond = 1000 - (Date.now() % 1000);
    let interval: number | undefined;
    const timeout = window.setTimeout(() => {
      tick();
      interval = window.setInterval(tick, 1000);
    }, toNextSecond);

    return () => {
      window.clearTimeout(timeout);
      if (interval) window.clearInterval(interval);
    };
  }, []);

  const cells = [
    { value: left.days, label: 'dias' },
    { value: left.hours, label: 'horas' },
    { value: left.minutes, label: 'min' },
    { value: left.seconds, label: 'seg' },
  ];

  return (
    <div className="mp-x-countdown" role="timer" aria-label="Contagem até ao dia de Natal">
      {cells.map((cell) => (
        <span key={cell.label} className="mp-x-countdown__cell">
          <span className="mp-x-countdown__value tabular">{String(cell.value).padStart(2, '0')}</span>
          <span className="mp-x-countdown__label">{cell.label}</span>
        </span>
      ))}
    </div>
  );
}
