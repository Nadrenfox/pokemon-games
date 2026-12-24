import { useId } from 'react';
import type { PokeballKind } from '../utils/gachaLogic';

interface PokeballIconProps {
  kind: PokeballKind;
  size?: number;
  className?: string;
}

const POKEBALL_LABELS: Record<PokeballKind, string> = {
  poke: 'Poké Ball',
  great: 'Super Ball',
  ultra: 'Ultra Ball',
  master: 'Master Ball',
  beast: 'Beast Ball',
  luxury: 'Luxury Ball',
};

/**
 * Ícono SVG vectorial nítido para las 6 Poké Balls del Gacha.
 */
export function PokeballIcon({ kind, size = 76, className = '' }: PokeballIconProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `pokeball-clip-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`pokeball-svg pokeball-svg--${kind} ${className}`.trim()}
      role="img"
      aria-label={POKEBALL_LABELS[kind]}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="38" />
        </clipPath>
      </defs>

      {/* Puntas doradas exteriores exclusivas de la Beast Ball */}
      {kind === 'beast' && (
        <g stroke="#111111" strokeWidth="3.5" strokeLinejoin="round">
          <polygon points="18,18 33,24 24,33" fill="#facc15" />
          <polygon points="82,18 76,33 67,24" fill="#facc15" />
          <polygon points="18,82 24,67 33,76" fill="#facc15" />
          <polygon points="82,82 67,76 76,67" fill="#facc15" />
        </g>
      )}

      {/* Interior recortado al círculo de la Poké Ball */}
      <g clipPath={`url(#${clipId})`}>
        {kind === 'poke' && (
          <>
            <rect x="8" y="8" width="84" height="42" fill="#ef4444" />
            <rect x="8" y="50" width="84" height="42" fill="#f8fafc" />
          </>
        )}

        {kind === 'great' && (
          <>
            <rect x="8" y="8" width="84" height="42" fill="#2563eb" />
            <rect x="8" y="50" width="84" height="42" fill="#f8fafc" />
            {/* Dos crestas rojas inclinadas a los lados */}
            <polygon points="10,23 36,36 30,45 8,34" fill="#ef4444" stroke="#111111" strokeWidth="2.5" />
            <polygon points="90,23 64,36 70,45 92,34" fill="#ef4444" stroke="#111111" strokeWidth="2.5" />
          </>
        )}

        {kind === 'ultra' && (
          <>
            <rect x="8" y="8" width="84" height="42" fill="#27272a" />
            <rect x="8" y="50" width="84" height="42" fill="#f8fafc" />
            {/* Franjas amarillas curvas en forma de H/U */}
            <path
              d="M 27 12 L 27 37 Q 27 45 34 45 L 34 12 Z"
              fill="#facc15"
              stroke="#111111"
              strokeWidth="2"
            />
            <path
              d="M 66 12 L 66 45 Q 73 45 73 37 L 73 12 Z"
              fill="#facc15"
              stroke="#111111"
              strokeWidth="2"
            />
            <rect x="33" y="13" width="34" height="7" fill="#facc15" />
          </>
        )}

        {kind === 'master' && (
          <>
            <rect x="8" y="8" width="84" height="42" fill="#7e22ce" />
            <rect x="8" y="50" width="84" height="42" fill="#f8fafc" />
            {/* Protuberancias rosa/magenta laterales */}
            <ellipse
              cx="23"
              cy="28"
              rx="10"
              ry="7.5"
              transform="rotate(-26 23 28)"
              fill="#ec4899"
              stroke="#111111"
              strokeWidth="2.4"
            />
            <ellipse
              cx="77"
              cy="28"
              rx="10"
              ry="7.5"
              transform="rotate(26 77 28)"
              fill="#ec4899"
              stroke="#111111"
              strokeWidth="2.4"
            />
            {/* M blanca centrada */}
            <path
              d="M 41 37 L 41 21 L 50 30 L 59 21 L 59 37"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {kind === 'beast' && (
          <>
            <rect x="8" y="8" width="84" height="42" fill="#1d4ed8" />
            <rect x="8" y="50" width="84" height="42" fill="#312e81" />
            {/* Líneas cruzadas celestes características */}
            <path
              d="M 12 20 L 88 80 M 88 20 L 12 80"
              stroke="#38bdf8"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M 22 14 Q 50 36 78 14 M 22 86 Q 50 64 78 86"
              fill="none"
              stroke="#67e8f9"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        )}

        {kind === 'luxury' && (
          <>
            <rect x="8" y="8" width="84" height="84" fill="#18181b" />
            {/* Anillos dorado y rojo superiores */}
            <ellipse
              cx="50"
              cy="25"
              rx="22"
              ry="9"
              fill="none"
              stroke="#facc15"
              strokeWidth="4.5"
            />
            <ellipse
              cx="50"
              cy="25"
              rx="15"
              ry="5.5"
              fill="#dc2626"
              stroke="#111111"
              strokeWidth="2"
            />
          </>
        )}

        {/* Banda central */}
        {kind === 'luxury' ? (
          <>
            <rect x="8" y="44" width="84" height="12" fill="#facc15" />
            <line x1="8" y1="44" x2="92" y2="44" stroke="#111111" strokeWidth="3" />
            <line x1="8" y1="56" x2="92" y2="56" stroke="#111111" strokeWidth="3" />
          </>
        ) : (
          <rect x="8" y="45" width="84" height="10" fill="#111111" />
        )}

        {/* Sombra inferior suave y brillo superior izquierdo */}
        <path
          d="M 18 72 A 38 38 0 0 0 84 36 A 36 36 0 0 1 18 72 Z"
          fill="rgba(0, 0, 0, 0.16)"
        />
        <ellipse
          cx="34"
          cy="27"
          rx="11"
          ry="5.5"
          transform="rotate(-28 34 27)"
          fill="rgba(255, 255, 255, 0.34)"
        />
      </g>

      {/* Contorno negro exterior definido */}
      <circle cx="50" cy="50" r="38" fill="none" stroke="#111111" strokeWidth="4.5" />

      {/* Botón central */}
      {kind === 'luxury' ? (
        <>
          <circle cx="50" cy="50" r="12.5" fill="#111111" />
          <circle cx="50" cy="50" r="8.5" fill="#fde047" stroke="#111111" strokeWidth="2.2" />
          <circle cx="50" cy="50" r="4.5" fill="#fef9c3" />
        </>
      ) : kind === 'beast' ? (
        <>
          <circle cx="50" cy="50" r="13" fill="#111111" />
          <circle cx="50" cy="50" r="9.5" fill="#facc15" />
          <circle cx="50" cy="50" r="6.5" fill="#f8fafc" stroke="#111111" strokeWidth="1.8" />
        </>
      ) : (
        <>
          <circle cx="50" cy="50" r="12.5" fill="#111111" />
          <circle cx="50" cy="50" r="7.5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.6" />
        </>
      )}
    </svg>
  );
}
