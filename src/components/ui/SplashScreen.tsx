/**
 * From Uiverse.io by Esca-Byte - https://uiverse.io/Esca-Byte/kind-puma-34
 * MIT License, Copyright (c) Esca-Byte (Suman kumar)
 *
 * Adaptado ao MultiPlus Academy:
 * - classes com o prefixo `mp-spines` (o original usava `spines-loader`,
 *   genérico o bastante para colidir com outros estilos);
 * - paleta da marca (Opção A): todas as lombadas em navy `#051D49` e a folha
 *   de ouro em dourado `#BC9D57`, mantendo animação, tempos e brilhos iguais;
 * - acessibilidade: `role="status"` + `aria-live`, movimento reduzido respeitado
 *   e texto legível (o original não anunciava nada e não tinha alternativa).
 */
import type { CSSProperties } from 'react';

const BRAND_NAVY = '#051D49';
const BRAND_GOLD = '#BC9D57';

/** Alturas das cinco lombadas — o desenho da onda vem destas diferenças. */
const SPINES_HEIGHT = [58, 74, 88, 70, 62];

function Book({ index, height }: { index: number; height: number }) {
  return (
    <span
      aria-hidden="true"
      className="mp-spines__book"
      style={{ '--i': index, '--hh': `${height}px` } as CSSProperties}
    />
  );
}

interface SplashScreenProps {
  /** Legenda sob as lombadas. Vazio esconde (útil em ecrãs pequenos). */
  label?: string;
  /** Ocupa a viewport inteira. Usado no arranque e como fallback de página. */
  fullscreen?: boolean;
  className?: string;
}

/**
 * Ecrã de carregamento da MultiPlus Academy.
 *
 * O arranque da app (primeiro paint) é feito pelo splash estático em
 * `index.html`; este componente é a versão React para o mesmo desenho e serve
 * de fallback ao `Suspense` dos portais.
 */
export default function SplashScreen({
  label = 'A carregar…',
  fullscreen = false,
  className = '',
}: SplashScreenProps) {
  return (
    <div
      className={`mp-splash ${fullscreen ? 'mp-splash--fullscreen' : ''} ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <div className="mp-spines" aria-hidden="true">
        {SPINES_HEIGHT.map((height, index) => (
          <Book key={index} index={index} height={height} />
        ))}
      </div>

      <img
        src="/brand/multiplus-lockup.png"
        alt=""
        width={951}
        height={240}
        className="mp-splash__logo"
        aria-hidden="true"
      />

      {label ? <p className="mp-splash__label">{label}</p> : null}
      <span className="sr-only">MultiPlus Academy está a carregar.</span>
    </div>
  );
}

export { BRAND_NAVY, BRAND_GOLD };
