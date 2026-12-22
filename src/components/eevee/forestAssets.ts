export const WORLD_WIDTH = 360;
export const WORLD_HEIGHT = 220;

export type PropKind =
  | 'oak'
  | 'pine'
  | 'bush'
  | 'berry-bush'
  | 'rose-bush-red'
  | 'rose-bush-pink'
  | 'stump';

export interface CoverBox {
  /** Semiancho lógico de cobertura detrás del objeto. */
  halfW: number;
  /** Altura lógica hacia arriba desde la base `y` donde el follaje tapa por completo. */
  height: number;
}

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
  /** Caja de cobertura detrás del follaje donde Eevee o Zorua quedan ocultos. */
  coverBox: CoverBox;
  canHide: boolean;
}

export interface HidingSpot {
  id: string;
  propId: string;
  x: number;
  y: number;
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

/** Árboles, arbustos grandes, rosales densos y tocones distribuidos por el claro. */
export const FOREST_PROPS: ForestProp[] = [
  // Borde superior de copas para enmarcar el claro
  { id: 'top-1', kind: 'pine', x: 26, y: 34, collideRx: 8, collideRy: 5, collideOffsetY: -2, coverBox: { halfW: 16, height: 30 }, canHide: true },
  { id: 'top-2', kind: 'oak', x: 74, y: 30, collideRx: 9, collideRy: 5, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },
  { id: 'top-3', kind: 'pine', x: 132, y: 28, collideRx: 8, collideRy: 5, collideOffsetY: -2, coverBox: { halfW: 16, height: 30 }, canHide: true },
  { id: 'top-4', kind: 'oak', x: 222, y: 30, collideRx: 9, collideRy: 5, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },
  { id: 'top-5', kind: 'pine', x: 282, y: 32, collideRx: 8, collideRy: 5, collideOffsetY: -2, coverBox: { halfW: 16, height: 30 }, canHide: true },
  { id: 'top-6', kind: 'oak', x: 334, y: 36, collideRx: 9, collideRy: 5, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },

  // Árboles interiores (se puede rodearlos por detrás y esconderse tras la copa)
  { id: 'oak-nw', kind: 'oak', x: 76, y: 82, collideRx: 8, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },
  { id: 'pine-n', kind: 'pine', x: 174, y: 74, collideRx: 7, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 16, height: 30 }, canHide: true },
  { id: 'oak-ne', kind: 'oak', x: 282, y: 84, collideRx: 8, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },
  { id: 'pine-ne', kind: 'pine', x: 322, y: 62, collideRx: 7, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 16, height: 30 }, canHide: true },
  { id: 'oak-c', kind: 'oak', x: 122, y: 118, collideRx: 8, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },
  { id: 'pine-w', kind: 'pine', x: 40, y: 144, collideRx: 7, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 16, height: 30 }, canHide: true },
  { id: 'oak-e', kind: 'oak', x: 328, y: 118, collideRx: 8, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },
  { id: 'oak-s', kind: 'oak', x: 216, y: 152, collideRx: 8, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },
  { id: 'oak-sw', kind: 'oak', x: 118, y: 174, collideRx: 8, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 20, height: 34 }, canHide: true },
  { id: 'pine-se', kind: 'pine', x: 222, y: 192, collideRx: 7, collideRy: 4, collideOffsetY: -2, coverBox: { halfW: 16, height: 30 }, canHide: true },

  // Arbustos grandes frondosos (48x42 px lógicos, cubren por completo a Eevee y Zorua)
  { id: 'bush-1', kind: 'berry-bush', x: 112, y: 86, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },
  { id: 'bush-3', kind: 'berry-bush', x: 74, y: 134, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },
  { id: 'bush-5', kind: 'berry-bush', x: 282, y: 210, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },

  // Rosales densos de rosas rojas y rosadas (48x42 px lógicos)
  { id: 'rose-1', kind: 'rose-bush-red', x: 52, y: 108, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },
  { id: 'rose-2', kind: 'rose-bush-pink', x: 142, y: 56, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },
  { id: 'rose-3', kind: 'rose-bush-red', x: 258, y: 56, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },
  { id: 'rose-4', kind: 'rose-bush-pink', x: 274, y: 126, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },
  { id: 'rose-5', kind: 'rose-bush-red', x: 82, y: 194, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },
  { id: 'rose-6', kind: 'rose-bush-pink', x: 334, y: 208, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },
  { id: 'rose-7', kind: 'rose-bush-red', x: 144, y: 198, collideRx: 10, collideRy: 2, collideOffsetY: 1, coverBox: { halfW: 19, height: 20 }, canHide: true },

  // Tocón decorativo junto al sendero
  { id: 'stump-1', kind: 'stump', x: 202, y: 122, collideRx: 6, collideRy: 3, collideOffsetY: -2, coverBox: { halfW: 8, height: 11 }, canHide: false },
];

/**
 * Puntos de escondite validados para Zorua detrás de robles, arbustos grandes y rosales densos.
 * Cada punto queda visualmente cubierto por completo (`y < prop.y` dentro del `coverBox`),
 * libre de colisiones y accesible a pie hasta <= 48 px.
 */
export const HIDING_SPOTS: HidingSpot[] = [
  // Detrás de robles interiores
  { id: 'spot-oak-nw', propId: 'oak-nw', x: 76, y: 71 },
  { id: 'spot-oak-ne', propId: 'oak-ne', x: 282, y: 73 },
  { id: 'spot-oak-c', propId: 'oak-c', x: 122, y: 107 },
  { id: 'spot-oak-e', propId: 'oak-e', x: 328, y: 107 },
  { id: 'spot-oak-s', propId: 'oak-s', x: 216, y: 141 },
  { id: 'spot-oak-sw', propId: 'oak-sw', x: 118, y: 163 },

  // Detrás de arbustos grandes y de bayas
  { id: 'spot-bush-1', propId: 'bush-1', x: 112, y: 80 },
  { id: 'spot-bush-3', propId: 'bush-3', x: 74, y: 128 },
  { id: 'spot-bush-5', propId: 'bush-5', x: 282, y: 204 },

  // Detrás de rosales densos
  { id: 'spot-rose-1', propId: 'rose-1', x: 52, y: 102 },
  { id: 'spot-rose-2', propId: 'rose-2', x: 142, y: 50 },
  { id: 'spot-rose-3', propId: 'rose-3', x: 258, y: 50 },
  { id: 'spot-rose-4', propId: 'rose-4', x: 274, y: 120 },
  { id: 'spot-rose-5', propId: 'rose-5', x: 82, y: 188 },
  { id: 'spot-rose-6', propId: 'rose-6', x: 334, y: 202 },
  { id: 'spot-rose-7', propId: 'rose-7', x: 144, y: 192 },
];

const PATH_POINTS: [number, number][] = [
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

/** Comprueba si una coordenada cae sobre el sendero o el estanque para no pintar flores encima. */
function isOverPathOrPond(x: number, y: number): boolean {
  const pdx = x - FOREST_POND.cx;
  const pdy = y - FOREST_POND.cy;
  if ((pdx * pdx) / ((FOREST_POND.rx + 4) ** 2) + (pdy * pdy) / ((FOREST_POND.ry + 4) ** 2) <= 1) {
    return true;
  }

  for (let i = 0; i < PATH_POINTS.length - 1; i++) {
    const [x1, y1] = PATH_POINTS[i];
    const [x2, y2] = PATH_POINTS[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lenSq)) : 0;
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    if (Math.abs(x - px) <= 14 && Math.abs(y - py) <= 10) {
      return true;
    }
  }
  return false;
}

/** Dibuja una flor pixel art de 4 pétalos en el suelo. */
function drawTinyFlower(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  petal: string,
  center: string
) {
  ctx.fillStyle = '#265c23';
  ctx.fillRect(fx, fy + 2, 2, 2);
  ctx.fillStyle = petal;
  ctx.fillRect(fx - 1, fy, 1, 1);
  ctx.fillRect(fx + 2, fy, 1, 1);
  ctx.fillRect(fx, fy - 1, 2, 1);
  ctx.fillRect(fx, fy + 1, 2, 1);
  ctx.fillStyle = center;
  ctx.fillRect(fx, fy, 2, 1);
}

/** Dibuja una rosa pixel art en el suelo con hojitas verdes. */
function drawGroundRose(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  variant: 'red' | 'pink'
) {
  // Hojas base
  ctx.fillStyle = '#1d5627';
  ctx.fillRect(rx - 2, ry + 1, 6, 2);
  ctx.fillStyle = '#2f823a';
  ctx.fillRect(rx - 1, ry + 1, 4, 1);

  // Capullo de rosa
  const outer = variant === 'red' ? '#991b1b' : '#be185d';
  const mid = variant === 'red' ? '#ef4444' : '#f472b6';
  const light = variant === 'red' ? '#fca5a5' : '#fbcfe8';

  ctx.fillStyle = outer;
  ctx.fillRect(rx, ry - 1, 3, 3);
  ctx.fillStyle = mid;
  ctx.fillRect(rx, ry - 1, 2, 2);
  ctx.fillStyle = light;
  ctx.fillRect(rx + 1, ry - 1, 1, 1);
}

/** Genera el lienzo offscreen con el suelo del claro (hierba, senderos, flores, rosas, estanque). */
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

  // Campos de césped suave para resaltar praderas de flores y rosales
  const meadowPatches: [number, number, number, number, string][] = [
    [54, 62, 24, 14, '#59aa4e'],
    [104, 60, 22, 12, '#59aa4e'],
    [258, 66, 26, 14, '#59aa4e'],
    [98, 148, 22, 13, '#59aa4e'],
    [248, 140, 20, 12, '#59aa4e'],
    [66, 184, 24, 14, '#59aa4e'],
    [324, 166, 20, 14, '#59aa4e'],
  ];
  for (const [mx, my, rx, ry, col] of meadowPatches) {
    drawPixelEllipse(ctx, mx, my, rx, ry, col);
  }

  // Borde exterior del sendero
  for (let i = 0; i < PATH_POINTS.length - 1; i++) {
    const [x1, y1] = PATH_POINTS[i];
    const [x2, y2] = PATH_POINTS[i + 1];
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
  for (let i = 0; i < PATH_POINTS.length - 1; i++) {
    const [x1, y1] = PATH_POINTS[i];
    const [x2, y2] = PATH_POINTS[i + 1];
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

  // Campos densos de flores variadas (amarillas, azules, blancas, violetas)
  const flowerPalette: [string, string][] = [
    ['#fde047', '#d97706'], // amarillas
    ['#60a5fa', '#fef08a'], // azules
    ['#ffffff', '#f59e0b'], // blancas
    ['#c084fc', '#fde047'], // violetas
  ];

  const flowerFields: { cx: number; cy: number; rx: number; ry: number; count: number; seed: number }[] = [
    { cx: 52, cy: 58, rx: 22, ry: 12, count: 14, seed: 11 },
    { cx: 108, cy: 58, rx: 20, ry: 10, count: 11, seed: 23 },
    { cx: 258, cy: 68, rx: 24, ry: 12, count: 14, seed: 37 },
    { cx: 306, cy: 76, rx: 16, ry: 12, count: 9, seed: 53 },
    { cx: 98, cy: 148, rx: 20, ry: 12, count: 12, seed: 71 },
    { cx: 246, cy: 138, rx: 18, ry: 10, count: 10, seed: 89 },
    { cx: 66, cy: 184, rx: 22, ry: 12, count: 13, seed: 101 },
    { cx: 196, cy: 194, rx: 16, ry: 10, count: 9, seed: 131 },
    { cx: 326, cy: 160, rx: 16, ry: 14, count: 10, seed: 149 },
  ];

  for (const field of flowerFields) {
    for (let i = 0; i < field.count; i++) {
      const h1 = (((i + 1) * 73856093) ^ (field.seed * 19349663)) >>> 0;
      const h2 = (((i + 5) * 83492791) ^ (field.seed * 2971215073)) >>> 0;
      const fx = Math.round(field.cx + ((h1 % 100) / 50 - 1) * field.rx);
      const fy = Math.round(field.cy + ((h2 % 100) / 50 - 1) * field.ry);
      if (fx < 14 || fx > WORLD_WIDTH - 14 || fy < 26 || fy > WORLD_HEIGHT - 10) continue;
      if (isOverPathOrPond(fx, fy)) continue;
      const [petal, center] = flowerPalette[(h1 + i) % flowerPalette.length];
      drawTinyFlower(ctx, fx, fy, petal, center);
    }
  }

  // Campos y macizos de rosas rojas y rosadas en el suelo
  const roseBeds: { cx: number; cy: number; variant: 'red' | 'pink' | 'mixed'; count: number; seed: number }[] = [
    { cx: 56, cy: 114, variant: 'red', count: 7, seed: 211 },
    { cx: 142, cy: 64, variant: 'pink', count: 7, seed: 223 },
    { cx: 256, cy: 62, variant: 'red', count: 6, seed: 229 },
    { cx: 274, cy: 132, variant: 'pink', count: 7, seed: 239 },
    { cx: 86, cy: 198, variant: 'mixed', count: 8, seed: 251 },
    { cx: 326, cy: 196, variant: 'pink', count: 6, seed: 263 },
    { cx: 144, cy: 204, variant: 'red', count: 6, seed: 271 },
    { cx: 206, cy: 90, variant: 'mixed', count: 6, seed: 283 },
  ];

  for (const bed of roseBeds) {
    for (let i = 0; i < bed.count; i++) {
      const h1 = (((i + 3) * 49979687) ^ (bed.seed * 15485863)) >>> 0;
      const h2 = (((i + 7) * 67867967) ^ (bed.seed * 32452843)) >>> 0;
      const rx = Math.round(bed.cx + ((h1 % 100) / 50 - 1) * 18);
      const ry = Math.round(bed.cy + ((h2 % 100) / 50 - 1) * 8);
      if (rx < 14 || rx > WORLD_WIDTH - 14 || ry < 26 || ry > WORLD_HEIGHT - 8) continue;
      if (isOverPathOrPond(rx, ry)) continue;
      const v = bed.variant === 'mixed' ? (i % 2 === 0 ? 'red' : 'pink') : bed.variant;
      drawGroundRose(ctx, rx, ry, v);
    }
  }

  // Honguitos decorativos cerca de los árboles
  const mushrooms: [number, number][] = [
    [60, 86],
    [298, 88],
    [102, 178],
    [206, 156],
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

/** Pre-renderiza sprites pixel art nítidos para árboles, arbustos grandes, rosales y tocones. */
export function createPropSprites(): SpriteMap {
  return {
    oak: renderOakSprite(),
    pine: renderPineSprite(),
    bush: renderBushSprite(false),
    'berry-bush': renderBushSprite(true),
    'rose-bush-red': renderRoseBushSprite('red'),
    'rose-bush-pink': renderRoseBushSprite('pink'),
    stump: renderStumpSprite(),
  };
}

function renderOakSprite(): HTMLCanvasElement {
  const w = 50;
  const h = 54;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Sombra en la base
  drawPixelEllipse(ctx, 25, 50, 15, 4, 'rgba(18, 42, 18, 0.35)');

  // Tronco
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(20, 34, 10, 16);
  ctx.fillStyle = '#6e4226';
  ctx.fillRect(21, 34, 8, 15);
  ctx.fillStyle = '#8b5734';
  ctx.fillRect(22, 35, 3, 13);
  // Raíces
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(18, 48, 14, 2);

  // Copa contorno oscuro amplia para ocultar completamente al personaje detrás
  drawPixelEllipse(ctx, 25, 22, 22, 16, '#1b4722');
  drawPixelEllipse(ctx, 14, 25, 12, 11, '#1b4722');
  drawPixelEllipse(ctx, 36, 25, 12, 11, '#1b4722');
  drawPixelEllipse(ctx, 25, 13, 16, 11, '#1b4722');

  // Follaje medio
  drawPixelEllipse(ctx, 25, 22, 20, 14, '#286a2f');
  drawPixelEllipse(ctx, 14, 24, 10, 9, '#286a2f');
  drawPixelEllipse(ctx, 36, 24, 10, 9, '#286a2f');
  drawPixelEllipse(ctx, 25, 13, 14, 10, '#286a2f');

  // Hojas iluminadas
  drawPixelEllipse(ctx, 24, 17, 15, 9, '#3d913e');
  drawPixelEllipse(ctx, 14, 20, 7, 6, '#3d913e');
  drawPixelEllipse(ctx, 34, 20, 7, 6, '#3d913e');
  drawPixelEllipse(ctx, 24, 11, 10, 6, '#58b34e');
  ctx.fillStyle = '#7ed468';
  ctx.fillRect(18, 7, 6, 2);
  ctx.fillRect(27, 9, 5, 2);
  ctx.fillRect(12, 16, 4, 2);

  return c;
}

function renderPineSprite(): HTMLCanvasElement {
  const w = 44;
  const h = 54;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawPixelEllipse(ctx, 22, 50, 13, 4, 'rgba(18, 42, 18, 0.35)');

  // Tronco
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(18, 39, 8, 11);
  ctx.fillStyle = '#754728';
  ctx.fillRect(19, 39, 5, 10);

  // Tres niveles triangulares pixel art más frondosos
  const tiers = [
    { topY: 22, height: 20, halfW: 19 },
    { topY: 12, height: 17, halfW: 15 },
    { topY: 2, height: 14, halfW: 10 },
  ];

  for (const tier of tiers) {
    for (let dy = 0; dy < tier.height; dy++) {
      const span = Math.max(1, Math.round(((dy + 1) / tier.height) * tier.halfW));
      const y = tier.topY + dy;
      ctx.fillStyle = '#163d24';
      ctx.fillRect(22 - span, y, span * 2, 1);
      if (dy < tier.height - 1 && span > 2) {
        ctx.fillStyle = '#245e35';
        ctx.fillRect(22 - span + 1, y, span * 2 - 2, 1);
        ctx.fillStyle = '#367d47';
        ctx.fillRect(22 - span + 2, y, Math.max(1, span - 1), 1);
      }
    }
  }

  // Destellos superiores
  ctx.fillStyle = '#58a85e';
  ctx.fillRect(20, 4, 2, 3);
  ctx.fillRect(17, 15, 3, 2);
  ctx.fillRect(14, 26, 4, 2);

  return c;
}

/** Dibuja la masa base de un arbusto grande (48x42 px lógicos) para cubrir por completo a Eevee/Zorua. */
function drawLargeBushBase(
  ctx: CanvasRenderingContext2D,
  palette: { outline: string; mid: string; light: string; highlight: string }
) {
  drawPixelEllipse(ctx, 24, 38, 20, 4, 'rgba(18, 42, 18, 0.35)');

  // Contorno oscuro de copa alta y ancha
  drawPixelEllipse(ctx, 24, 20, 19, 17, palette.outline);
  drawPixelEllipse(ctx, 13, 21, 12, 13, palette.outline);
  drawPixelEllipse(ctx, 35, 21, 12, 13, palette.outline);
  drawPixelEllipse(ctx, 12, 27, 11, 10, palette.outline);
  drawPixelEllipse(ctx, 36, 27, 11, 10, palette.outline);
  drawPixelEllipse(ctx, 24, 28, 21, 10, palette.outline);

  // Cuerpo verde medio
  drawPixelEllipse(ctx, 24, 20, 17, 15, palette.mid);
  drawPixelEllipse(ctx, 13, 21, 10, 11, palette.mid);
  drawPixelEllipse(ctx, 35, 21, 10, 11, palette.mid);
  drawPixelEllipse(ctx, 12, 27, 9, 8, palette.mid);
  drawPixelEllipse(ctx, 36, 27, 9, 8, palette.mid);
  drawPixelEllipse(ctx, 24, 28, 19, 8, palette.mid);

  // Volumen iluminado
  drawPixelEllipse(ctx, 23, 15, 13, 9, palette.light);
  drawPixelEllipse(ctx, 14, 18, 8, 6, palette.light);
  drawPixelEllipse(ctx, 33, 19, 7, 6, palette.light);
  drawPixelEllipse(ctx, 23, 11, 9, 5, palette.highlight);

  // Hojitas sueltas en lo alto
  ctx.fillStyle = palette.highlight;
  ctx.fillRect(17, 6, 5, 2);
  ctx.fillRect(27, 8, 4, 2);
  ctx.fillRect(10, 14, 3, 2);
}

function renderBushSprite(withBerries: boolean): HTMLCanvasElement {
  const w = 48;
  const h = 42;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawLargeBushBase(ctx, {
    outline: '#194520',
    mid: '#2c7333',
    light: '#469e47',
    highlight: '#6ec962',
  });

  if (withBerries) {
    const berries: [number, number, string][] = [
      [11, 17, '#ef4444'],
      [18, 11, '#f43f5e'],
      [27, 13, '#ef4444'],
      [35, 19, '#fb7185'],
      [15, 27, '#ef4444'],
      [24, 23, '#f43f5e'],
      [32, 28, '#ef4444'],
      [20, 32, '#fb7185'],
    ];
    for (const [bx, by, col] of berries) {
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, 3, 3);
      ctx.fillStyle = '#fecdd3';
      ctx.fillRect(bx, by, 1, 1);
    }
  }

  return c;
}

function renderRoseBushSprite(variant: 'red' | 'pink'): HTMLCanvasElement {
  const w = 48;
  const h = 42;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawLargeBushBase(ctx, {
    outline: '#14381c',
    mid: '#1f5e2c',
    light: '#2f823c',
    highlight: '#4dab57',
  });

  const outer = variant === 'red' ? '#881337' : '#9d174d';
  const main = variant === 'red' ? '#dc2626' : '#ec4899';
  const bright = variant === 'red' ? '#f87171' : '#f472b6';
  const center = variant === 'red' ? '#fecaca' : '#fce7f3';

  const roses: [number, number][] = [
    [13, 15],
    [23, 10],
    [32, 15],
    [9, 25],
    [19, 22],
    [29, 24],
    [37, 27],
    [15, 31],
    [26, 32],
  ];

  for (const [rx, ry] of roses) {
    // Hojas oscuras enmarcando cada rosa
    ctx.fillStyle = '#14381c';
    ctx.fillRect(rx - 1, ry + 1, 5, 3);
    // Pétalos en capas
    ctx.fillStyle = outer;
    ctx.fillRect(rx, ry, 4, 4);
    ctx.fillStyle = main;
    ctx.fillRect(rx, ry, 3, 3);
    ctx.fillStyle = bright;
    ctx.fillRect(rx + 1, ry, 2, 2);
    ctx.fillStyle = center;
    ctx.fillRect(rx + 1, ry + 1, 1, 1);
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
 * Comprueba si Eevee o Zorua se encuentran visualmente detrás de algún árbol, arbusto o rosal
 * según el orden de profundidad (Y-sorting) y la caja de cobertura `coverBox`.
 */
export function findHidingCover(x: number, y: number): ForestProp | null {
  for (const prop of FOREST_PROPS) {
    if (!prop.canHide) continue;
    const isBehindDepth = y < prop.y && y >= prop.y - prop.coverBox.height;
    const isWithinCanopy = Math.abs(x - prop.x) <= prop.coverBox.halfW;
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
