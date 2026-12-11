/**
 * Ilustração de programa, desenhada em SVG.
 *
 * O catálogo não pode depender de fotografias que não temos, e um retângulo
 * cinzento no lugar de um programa faz a página parecer inacabada. Daí uma
 * cena estável — caderno aberto, lápis, marcador — em que só a inclinação e o
 * tom do lápis variam com o programa, para que cartões seguidos não fiquem
 * todos iguais sem introduzir cores fora da marca.
 *
 * Nada aqui é conteúdo: `aria-hidden`. O título ao lado é que informa.
 */

interface CourseArtProps {
  /** Muda a inclinação e o tom do lápis. Qualquer inteiro serve. */
  seed?: number;
  className?: string;
}

const PENCILS = ['#BC9D57', '#8FA3C4', '#C9A66B', '#7E93B8'];

export function CourseArt({ seed = 0, className = '' }: CourseArtProps) {
  const index = Math.abs(seed) % PENCILS.length;
  const tilt = [-13, 7, -5, 12][index];

  return (
    <svg
      viewBox="0 0 320 180"
      className={className}
      role="presentation"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid SLICE"
    >
      <rect width="320" height="180" fill="#F1EDE4" />

      {/* Luz suave a partir do canto superior esquerdo — dá o "papel em cima da mesa". */}
      <defs>
        <radialGradient id="mp-art-light" cx="28%" cy="18%" r="78%">
          <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFDF8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill="url(#mp-art-light)" />

      {/* Sombra do caderno, difusa e deslocada para baixo. */}
      <ellipse cx="150" cy="131" rx="104" ry="15" fill="#101827" opacity="0.07" />

      {/* Caderno aberto: duas páginas com a curva da lombada. */}
      <g>
        <path
          d="M42 92 C78 78 118 78 146 92 C174 78 214 78 250 92 L250 128
             C214 114 174 114 146 128 C118 114 78 114 42 128 Z"
          fill="#FBFAF7"
          stroke="#101827"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Lombada */}
        <path d="M146 92 L146 128" stroke="#101827" strokeWidth="2.2" strokeLinecap="round" />
        {/* Linhas de escrita — mais curtas em cima, como texto a acabar. */}
        <g stroke="#CFC7B8" strokeWidth="2.4" strokeLinecap="round">
          <path d="M62 96 C88 87 116 87 134 95" />
          <path d="M62 105 C88 96 112 96 130 103" />
          <path d="M62 114 C86 106 108 106 126 112" />
          <path d="M158 95 C176 87 204 87 230 96" />
          <path d="M162 103 C180 96 204 96 228 105" />
        </g>
      </g>

      {/* Lápis apoiado na página direita */}
      <g transform={`translate(232 34) rotate(${tilt})`}>
        <rect x="0" y="0" width="11" height="62" rx="2.5" fill={PENCILS[index]} />
        <rect x="0" y="0" width="11" height="9" rx="2.5" fill="#8E7A5A" />
        <rect x="0" y="9" width="11" height="2" fill="#DED2B4" opacity="0.7" />
        <path
          d="M0 62 L5.5 78 L11 62 Z"
          fill="#F5E8C8"
          stroke="#101827"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M3.6 72 L5.5 78 L7.4 72 Z" fill="#101827" />
      </g>

      {/* Um traço de marcador na página esquerda: a ideia de "estudar a sério". */}
      <path
        d="M66 122 C92 116 116 116 138 120"
        stroke="#BC9D57"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}
