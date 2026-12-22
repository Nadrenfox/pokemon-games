export const WORLD_WIDTH = 360;
export const WORLD_HEIGHT = 220;

export type PropKind = 'oak' | 'pine' | 'bush' | 'berry-bush' | 'stump';

export interface ForestProp {
  id: string;
  kind: PropKind;
  /** Coordenada X del centro del objeto en el mundo. */
  x: number;
  /** Coordenada Y de la base (línea de Y-sorting). */
  y: number;
  /** Radio o semiancho de colisión del tronco/base. */
  collideRx: number;
  collideRy: number;
  /** Offset vertical del centro de colisión respecto a y. */
  collideOffsetY: number;
  /** Zona detrás del follaje donde Eevee cuenta como escondido. */
  hideHalfW: number;
  hideHeight: number;
  canHide: boolean;
}

export interface PondArea {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export const FOREST_POND: PondArea = {
  cx: 286,
  cy: 162,
  rx: 28,
  ry: 16,
};

/** Árboles, arbustos y tocones distribuidos por el claro del bosque. */
export const FOREST_PROPS: ForestProp[] = [
  // Borde superior de copas para enmarcar el claro
  { id: 'top-1', kind: 'pine', x: 26, y: 34, collideRx: 8, collideRy: 5, collideOffsetY: -2, hideHalfW: 14, hideHeight: 28, canHide: true },
  { id: 'top-2', kind: 'oak', x: 74, y: 30, collideRx: 9, collideRy: 5, collideOffsetY: -2, hideHalfW: 17, hideHeight: 30, canHide: true },
  { id: 'top-3', kind: 'pine', x: 132, y: 28, collideRx: 8, collideRy: 5, collideOffsetY: -2, hideHalfW: 14, hideHeight: 28, canHide: true },
  { id: 'top-4', kind: 'oak', x: 222, y: 30, collideRx: 9, collideRy: 5, collideOffsetY: -2, hideHalfW: 17, hideHeight: 30, canHide: true },
  { id: 'top-5', kind: 'pine', x: 282, y: 32, collideRx: 8, collideRy: 5, collideOffsetY: -2, hideHalfW: 14, hideHeight: 28, canHide: true },
  { id: 'top-6', kind: 'oak', x: 334, y: 36, collideRx: 9, collideRy: 5, collideOffsetY: -2, hideHalfW: 17, hideHeight: 30, canHide: true },

  // Árboles interiores (se puede rodearlos por detrás y esconderse tras la copa)
  { id: 'oak-nw', kind: 'oak', x: 82, y: 86, collideRx: 8, collideRy: 4, collideOffsetY: -2, hideHalfW: 17, hideHeight: 32, canHide: true },
  { id: 'pine-n', kind: 'pine', x: 184, y: 74, collideRx: 7, collideRy: 4, collideOffsetY: -2, hideHalfW: 14, hideHeight: 30, canHide: true },
  { id: 'oak-ne', kind: 'oak', x: 276, y: 88, collideRx: 8, collideRy: 4, collideOffsetY: -2, hideHalfW: 17, hideHeight: 32, canHide: true },
  { id: 'pine-w', kind: 'pine', x: 46, y: 146, collideRx: 7, collideRy: 4, collideOffsetY: -2, hideHalfW: 14, hideHeight: 30, canHide: true },
  { id: 'oak-sw', kind: 'oak', x: 120, y: 168, collideRx: 8, collideRy: 4, collideOffsetY: -2, hideHalfW: 17, hideHeight: 32, canHide: true },
  { id: 'pine-se', kind: 'pine', x: 228, y: 182, collideRx: 7, collideRy: 4, collideOffsetY: -2, hideHalfW: 14, hideHeight: 30, canHide: true },
  { id: 'oak-e', kind: 'oak', x: 326, y: 122, collideRx: 8, collideRy: 4, collideOffsetY: -2, hideHalfW: 17, hideHeight: 32, canHide: true },

  // Arbustos frondosos para esconderse fácilmente
  { id: 'bush-1', kind: 'berry-bush', x: 132, y: 92, collideRx: 7, collideRy: 3, collideOffsetY: -2, hideHalfW: 13, hideHeight: 20, canHide: true },
  { id: 'bush-2', kind: 'bush', x: 232, y: 108, collideRx: 7, collideRy: 3, collideOffsetY: -2, hideHalfW: 13, hideHeight: 19, canHide: true },
  { id: 'bush-3', kind: 'berry-bush', x: 80, y: 136, collideRx: 7, collideRy: 3, collideOffsetY: -2, hideHalfW: 13, hideHeight: 20, canHide: true },
  { id: 'bush-4', kind: 'bush', x: 174, y: 150, collideRx: 7, collideRy: 3, collideOffsetY: -2, hideHalfW: 13, hideHeight: 19, canHide: true },
  { id: 'bush-5', kind: 'berry-bush', x: 296, y: 198, collideRx: 7, collideRy: 3, collideOffsetY: -2, hideHalfW: 13, hideHeight: 20, canHide: true },
  { id: 'bush-6', kind: 'bush', x: 36, y: 194, collideRx: 7, collideRy: 3, collideOffsetY: -2, hideHalfW: 13, hideHeight: 19, canHide: true },

  // Tocón decorativo junto al sendero
  { id: 'stump-1', kind: 'stump', x: 202, y: 122, collideRx: 6, collideRy: 3, collideOffsetY: -2, hideHalfW: 8, hideHeight: 11, canHide: false },
];

/** Genera el lienzo offscreen con el suelo del claro (hierba, senderos, flores, estanque). */
export function createGroundCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Base verde bosque
  ctx.fillStyle = '#4e9a45';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Parches de hierba pixelada deterministas
  for (let y = 0; y < WORLD_HEIGHT; y += 4) {
    for (let x = 0; x < WORLD_WIDTH; x += 4) {
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (h % 7 === 0) {
        ctx.fillStyle = '#448b3c';
        ctx.fillRect(x, y, 4, 4);
      } else if (h % 13 === 0) {
        ctx.fillStyle = '#5cab50';
        ctx.fillRect(x, y, 3, 2);
      }
    }
  }

  // Borde sombreado arriba/laterales bajo la arboleda
  ctx.fillStyle = '#387634';
  ctx.fillRect(0, 0, WORLD_WIDTH, 22);
  ctx.fillRect(0, 0, 10, WORLD_HEIGHT);
  ctx.fillRect(WORLD_WIDTH - 10, 0, 10, WORLD_HEIGHT);

  // Sendero de tierra serpenteante (puntos de control)
  const pathPoints: [number, number][] = [
    [180, 219],
    [176, 192],
    [164, 168],
    [152, 146],
    [156, 124],
    [178, 112],
    [208, 104],
    [232, 86],
    [214, 62],
    [182, 46],
    [178, 22],
  ];

  // Borde exterior del sendero
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const [x1, y1] = pathPoints[i];
    const [x2, y2] = pathPoints[i + 1];
    const steps = 18;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = Math.round(x1 + (x2 - x1) * t);
      const py = Math.round(y1 + (y2 - y1) * t);
      ctx.fillStyle = '#9c7848';
      ctx.fillRect(px - 11, py - 7, 22, 14);
    }
  }

  // Centro claro del sendero + textura de piedritas
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const [x1, y1] = pathPoints[i];
    const [x2, y2] = pathPoints[i + 1];
    const steps = 18;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = Math.round(x1 + (x2 - x1) * t);
      const py = Math.round(y1 + (y2 - y1) * t);
      ctx.fillStyle = '#cfa972';
      ctx.fillRect(px - 8, py - 5, 16, 10);
      if ((i + s) % 4 === 0) {
        ctx.fillStyle = '#dfb984';
        ctx.fillRect(px - 4 + (s % 5), py - 2, 3, 2);
      }
      if ((i * 3 + s) % 7 === 0) {
        ctx.fillStyle = '#8b683b';
        ctx.fillRect(px + (s % 7) - 3, py + 1, 2, 2);
      }
    }
  }

  // Estanque pixel art abajo a la derecha
  drawPixelEllipse(ctx, FOREST_POND.cx, FOREST_POND.cy, FOREST_POND.rx + 2, FOREST_POND.ry + 2, '#6f7e58');
  drawPixelEllipse(ctx, FOREST_POND.cx, FOREST_POND.cy, FOREST_POND.rx, FOREST_POND.ry, '#3b82b8');
  drawPixelEllipse(ctx, FOREST_POND.cx - 2, FOREST_POND.cy - 2, FOREST_POND.rx - 5, FOREST_POND.ry - 4, '#56a4db');

  // Flores pixel art repartidas por la hierba
  const flowers: [number, number, string][] = [
    [54, 62, '#fde047'],
    [62, 68, '#ffffff'],
    [106, 56, '#f472b6'],
    [152, 60, '#ffffff'],
    [254, 58, '#fde047'],
    [306, 70, '#93c5fd'],
    [30, 114, '#ffffff'],
    [104, 114, '#fde047'],
    [146, 184, '#f472b6'],
    [206, 152, '#93c5fd'],
    [252, 134, '#ffffff'],
    [332, 166, '#fde047'],
    [76, 192, '#93c5fd'],
    [194, 202, '#ffffff'],
  ];

  for (const [fx, fy, petal] of flowers) {
    ctx.fillStyle = '#2d6229';
    ctx.fillRect(fx, fy + 2, 2, 2);
    ctx.fillStyle = petal;
    ctx.fillRect(fx - 1, fy, 1, 1);
    ctx.fillRect(fx + 2, fy, 1, 1);
    ctx.fillRect(fx, fy - 1, 2, 1);
    ctx.fillRect(fx, fy + 1, 2, 1);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(fx, fy, 2, 1);
  }

  // Honguitos decorativos cerca de los árboles
  const mushrooms: [number, number][] = [
    [64, 90],
    [292, 92],
    [104, 172],
  ];
  for (const [mx, my] of mushrooms) {
    ctx.fillStyle = '#f5e8d0';
    ctx.fillRect(mx + 1, my + 2, 2, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(mx, my, 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx + 1, my, 1, 1);
  }

  return canvas;
}

function drawPixelEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string
) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
        ctx.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }
}

export type SpriteMap = Record<PropKind, HTMLCanvasElement>;

/** Pre-renderiza sprites pixel art nítidos para árboles, arbustos y tocones. */
export function createPropSprites(): SpriteMap {
  return {
    oak: renderOakSprite(),
    pine: renderPineSprite(),
    bush: renderBushSprite(false),
    'berry-bush': renderBushSprite(true),
    stump: renderStumpSprite(),
  };
}

function renderOakSprite(): HTMLCanvasElement {
  const w = 44;
  const h = 48;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Sombra en la base
  drawPixelEllipse(ctx, 22, 44, 13, 4, 'rgba(18, 42, 18, 0.35)');

  // Tronco
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(17, 28, 10, 16);
  ctx.fillStyle = '#6e4226';
  ctx.fillRect(18, 28, 8, 15);
  ctx.fillStyle = '#8b5734';
  ctx.fillRect(19, 29, 3, 13);
  // Raíces
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(15, 42, 14, 2);

  // Copa contorno oscuro
  drawPixelEllipse(ctx, 22, 20, 19, 14, '#1b4722');
  drawPixelEllipse(ctx, 13, 22, 10, 9, '#1b4722');
  drawPixelEllipse(ctx, 31, 22, 10, 9, '#1b4722');
  drawPixelEllipse(ctx, 22, 12, 14, 10, '#1b4722');

  // Follaje medio
  drawPixelEllipse(ctx, 22, 20, 17, 12, '#286a2f');
  drawPixelEllipse(ctx, 13, 21, 9, 8, '#286a2f');
  drawPixelEllipse(ctx, 31, 21, 9, 8, '#286a2f');
  drawPixelEllipse(ctx, 22, 12, 12, 9, '#286a2f');

  // Hojas iluminadas
  drawPixelEllipse(ctx, 21, 15, 13, 8, '#3d913e');
  drawPixelEllipse(ctx, 13, 18, 6, 5, '#3d913e');
  drawPixelEllipse(ctx, 29, 18, 6, 5, '#3d913e');
  drawPixelEllipse(ctx, 21, 10, 9, 5, '#58b34e');
  ctx.fillStyle = '#7ed468';
  ctx.fillRect(16, 7, 5, 2);
  ctx.fillRect(24, 9, 4, 2);
  ctx.fillRect(11, 15, 3, 2);

  return c;
}

function renderPineSprite(): HTMLCanvasElement {
  const w = 36;
  const h = 48;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawPixelEllipse(ctx, 18, 44, 11, 4, 'rgba(18, 42, 18, 0.35)');

  // Tronco
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(14, 33, 8, 11);
  ctx.fillStyle = '#754728';
  ctx.fillRect(15, 33, 5, 10);

  // Tres niveles triangulares pixel art
  const tiers = [
    { topY: 18, height: 18, halfW: 16 },
    { topY: 10, height: 15, halfW: 13 },
    { topY: 2, height: 12, halfW: 9 },
  ];

  for (const tier of tiers) {
    for (let dy = 0; dy < tier.height; dy++) {
      const span = Math.max(1, Math.round(((dy + 1) / tier.height) * tier.halfW));
      const y = tier.topY + dy;
      ctx.fillStyle = '#163d24';
      ctx.fillRect(18 - span, y, span * 2, 1);
      if (dy < tier.height - 1 && span > 2) {
        ctx.fillStyle = '#245e35';
        ctx.fillRect(18 - span + 1, y, span * 2 - 2, 1);
        ctx.fillStyle = '#367d47';
        ctx.fillRect(18 - span + 2, y, Math.max(1, span - 1), 1);
      }
    }
  }

  // Destellos superiores
  ctx.fillStyle = '#58a85e';
  ctx.fillRect(16, 4, 2, 3);
  ctx.fillRect(14, 13, 3, 2);
  ctx.fillRect(12, 22, 3, 2);

  return c;
}

function renderBushSprite(withBerries: boolean): HTMLCanvasElement {
  const w = 32;
  const h = 26;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawPixelEllipse(ctx, 16, 22, 12, 3, 'rgba(18, 42, 18, 0.35)');
  drawPixelEllipse(ctx, 16, 14, 13, 9, '#194520');
  drawPixelEllipse(ctx, 10, 15, 8, 7, '#194520');
  drawPixelEllipse(ctx, 22, 15, 8, 7, '#194520');

  drawPixelEllipse(ctx, 16, 14, 11, 7, '#2c7333');
  drawPixelEllipse(ctx, 10, 15, 6, 5, '#2c7333');
  drawPixelEllipse(ctx, 22, 15, 6, 5, '#2c7333');

  drawPixelEllipse(ctx, 15, 11, 8, 5, '#469e47');
  drawPixelEllipse(ctx, 10, 13, 4, 3, '#469e47');
  ctx.fillStyle = '#6ec962';
  ctx.fillRect(12, 7, 5, 2);
  ctx.fillRect(19, 9, 3, 2);

  if (withBerries) {
    const berries: [number, number, string][] = [
      [9, 13, '#ef4444'],
      [15, 10, '#f43f5e'],
      [21, 14, '#ef4444'],
      [13, 16, '#fb7185'],
    ];
    for (const [bx, by, col] of berries) {
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, 2, 2);
      ctx.fillStyle = '#fecdd3';
      ctx.fillRect(bx, by, 1, 1);
    }
  }

  return c;
}

function renderStumpSprite(): HTMLCanvasElement {
  const w = 20;
  const h = 16;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawPixelEllipse(ctx, 10, 13, 7, 3, 'rgba(18, 42, 18, 0.35)');
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(5, 6, 10, 7);
  ctx.fillStyle = '#734527';
  ctx.fillRect(6, 7, 8, 5);
  drawPixelEllipse(ctx, 10, 6, 5, 3, '#4a2c18');
  drawPixelEllipse(ctx, 10, 6, 4, 2, '#d8aa72');
  ctx.fillStyle = '#b4834e';
  ctx.fillRect(9, 6, 2, 1);

  return c;
}

/**
 * Comprueba si Eevee se encuentra visualmente detrás de algún árbol o arbusto
 * según el orden de profundidad (Y-sorting).
 */
export function findHidingCover(eeveeX: number, eeveeY: number): ForestProp | null {
  for (const prop of FOREST_PROPS) {
    if (!prop.canHide) continue;
    const isBehindDepth = eeveeY < prop.y && eeveeY >= prop.y - prop.hideHeight;
    const isWithinCanopy = Math.abs(eeveeX - prop.x) <= prop.hideHalfW;
    if (isBehindDepth && isWithinCanopy) {
      return prop;
    }
  }
  return null;
}

/** Resuelve colisiones contra troncos, arbustos, estanque y bordes del mapa. */
export function clampAndCollide(nextX: number, nextY: number): { x: number; y: number } {
  let x = Math.max(18, Math.min(WORLD_WIDTH - 18, nextX));
  let y = Math.max(24, Math.min(WORLD_HEIGHT - 12, nextY));

  const eeveeRx = 6;
  const eeveeRy = 4;

  for (const prop of FOREST_PROPS) {
    const cy = prop.y + prop.collideOffsetY;
    const rx = prop.collideRx + eeveeRx;
    const ry = prop.collideRy + eeveeRy;
    const dx = x - prop.x;
    const dy = y - cy;
    const norm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
    if (norm < 1 && norm > 0.0001) {
      const scale = 1 / Math.sqrt(norm);
      x = prop.x + dx * scale;
      y = cy + dy * scale;
    } else if (norm <= 0.0001) {
      y = cy + ry;
    }
  }

  // Colisión con el estanque
  const pondRx = FOREST_POND.rx + eeveeRx - 2;
  const pondRy = FOREST_POND.ry + eeveeRy - 2;
  const pdx = x - FOREST_POND.cx;
  const pdy = y - FOREST_POND.cy;
  const pNorm = (pdx * pdx) / (pondRx * pondRx) + (pdy * pdy) / (pondRy * pondRy);
  if (pNorm < 1 && pNorm > 0.0001) {
    const scale = 1 / Math.sqrt(pNorm);
    x = FOREST_POND.cx + pdx * scale;
    y = FOREST_POND.cy + pdy * scale;
  }

  return {
    x: Math.max(18, Math.min(WORLD_WIDTH - 18, x)),
    y: Math.max(24, Math.min(WORLD_HEIGHT - 12, y)),
  };
}
