interface PokeCoinIconProps {
  size?: number;
  className?: string;
}

/**
 * Ícono SVG pixel art de la moneda dorada ("pesos") con la letra "P"
 * al estilo Pokémon Mundo Misterioso.
 */
export function PokeCoinIcon({ size = 20, className = '' }: PokeCoinIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`poke-coin-icon ${className}`.trim()}
      aria-hidden="true"
    >
      {/* Borde negro grueso exterior */}
      <rect x="5" y="1" width="6" height="1" fill="#111111" />
      <rect x="3" y="2" width="2" height="1" fill="#111111" />
      <rect x="11" y="2" width="2" height="1" fill="#111111" />
      <rect x="2" y="3" width="1" height="2" fill="#111111" />
      <rect x="13" y="3" width="1" height="2" fill="#111111" />
      <rect x="1" y="5" width="1" height="6" fill="#111111" />
      <rect x="14" y="5" width="1" height="6" fill="#111111" />
      <rect x="2" y="11" width="1" height="2" fill="#111111" />
      <rect x="13" y="11" width="1" height="2" fill="#111111" />
      <rect x="3" y="13" width="2" height="1" fill="#111111" />
      <rect x="11" y="13" width="2" height="1" fill="#111111" />
      <rect x="5" y="14" width="6" height="1" fill="#111111" />

      {/* Cuerpo dorado principal */}
      <rect x="5" y="2" width="6" height="12" fill="#facc15" />
      <rect x="3" y="3" width="10" height="10" fill="#facc15" />
      <rect x="2" y="5" width="12" height="6" fill="#facc15" />

      {/* Brillo superior izquierdo */}
      <rect x="5" y="2" width="4" height="1" fill="#fef9c3" />
      <rect x="3" y="3" width="3" height="1" fill="#fef9c3" />
      <rect x="3" y="4" width="1" height="2" fill="#fef9c3" />
      <rect x="2" y="5" width="1" height="3" fill="#fef08a" />

      {/* Cara inferior y borde derecho con sombra ocre */}
      <rect x="5" y="13" width="6" height="1" fill="#b45309" />
      <rect x="3" y="12" width="10" height="1" fill="#ca8a04" />
      <rect x="4" y="11" width="8" height="1" fill="#eab308" />
      <rect x="13" y="5" width="1" height="6" fill="#ca8a04" />
      <rect x="12" y="4" width="1" height="8" fill="#eab308" />

      {/* Sombra sutil de la letra P (desplazada +1px abajo-derecha) */}
      <rect x="6" y="5" width="2" height="7" fill="#b45309" />
      <rect x="8" y="5" width="3" height="1" fill="#b45309" />
      <rect x="10" y="6" width="1" height="2" fill="#b45309" />
      <rect x="8" y="8" width="3" height="1" fill="#b45309" />

      {/* Letra P central pixelada */}
      <rect x="5" y="4" width="2" height="7" fill="#713f12" />
      <rect x="7" y="4" width="3" height="1" fill="#713f12" />
      <rect x="9" y="5" width="2" height="2" fill="#713f12" />
      <rect x="7" y="7" width="3" height="1" fill="#713f12" />
      {/* Relleno claro interior del trazo de la P para contraste */}
      <rect x="6" y="4" width="1" height="6" fill="#fffbeb" />
      <rect x="7" y="4" width="2" height="1" fill="#fffbeb" />
      <rect x="9" y="5" width="1" height="2" fill="#fffbeb" />
      <rect x="7" y="7" width="2" height="1" fill="#fffbeb" />
    </svg>
  );
}
