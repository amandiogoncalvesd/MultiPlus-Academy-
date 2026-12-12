/**
 * Fio de luzes pendurado no topo da abertura.
 *
 * SVG inline: 11 lâmpadas sobre uma curva, animação única escalonada por
 * índice. Não usa `<animate>` (mais caro e sem respeito pelo movimento
 * reduzido pelo CSS global); a animação é uma classe, e o CSS desliga-a em
 * `prefers-reduced-motion`.
 *
 * O fio fica pendurado sobre a fotografia, por isso leva sempre
 * `aria-hidden`: é ornamento, e o cabeçalho real já está acima.
 */

interface FairyLightsProps {
  bulbs?: number;
  className?: string;
}

export default function FairyLights({ bulbs = 11, className = '' }: FairyLightsProps) {
  // A curva: desce até um meio mais baixo e volta a subir. Quanto mais largo
  // o fio, mais as lâmpadas se aproximam — daí o `viewBox` estável.
  const width = 1200;
  const height = 100;
  const start = { x: -40, y: -8 };
  const mid = { x: width / 2, y: 74 };
  const end = { x: width + 40, y: -8 };

  const pointAt = (t: number) => ({
    x: (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * mid.x + t * t * end.x,
    y: (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * mid.y + t * t * end.y,
  });

  const path = `M ${start.x} ${start.y} Q ${mid.x} ${mid.y * 2} ${end.x} ${end.y}`;

  return (
    <svg
      className={`mp-x-lights ${className}`.trim()}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* O fio: cabelo de ouro a 55%, nunca um traço grosso. */}
      <path d={path} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.25" strokeLinecap="round" />

      {Array.from({ length: bulbs }, (_, index) => {
        const t = (index + 0.5) / bulbs;
        const { x, y } = pointAt(t);
        const isAmber = index % 3 !== 1;
        return (
          <g key={index} className="mp-x-lights__bulb" style={{ animationDelay: `${(index % 5) * 0.42}s` }}>
            {/* A lâmpada: uma gota, não um círculo — lê melhor em tamanho pequeno. */}
            <path
              d={`M ${x} ${y} c 0 0 4.2 5.4 4.2 8.6 a 4.2 4.2 0 0 1 -8.4 0 c 0 -3.2 4.2 -8.6 4.2 -8.6 z`}
              fill={isAmber ? '#F2D9A0' : '#FFFDF8'}
            />
            <circle cx={x} cy={y + 8.6} r="9" fill={isAmber ? '#D9B368' : '#EBD7AC'} fillOpacity="0.22" />
          </g>
        );
      })}
    </svg>
  );
}
