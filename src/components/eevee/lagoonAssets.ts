import { WORLD_HEIGHT, WORLD_WIDTH, type PropKind } from './forestAssets';

export { WORLD_HEIGHT, WORLD_WIDTH };

export interface EllipseZone {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface RectZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LagoonProp {
  id: string;
  kind: PropKind | 'rock' | 'reeds';
  x: number;
  y: number;
  collideRx: number;
  collideRy: number;
}

export interface SteppingStone {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface GiantLilypad {
  x: number;
  y: number;
  rx: number;
  ry: number;
  hasFlower?: boolean;
}

/** Posición fija del Mudkip anfitrión (en la isla principal de la laguna). */
export const HOST_MUDKIP_POS = { x: 254, y: 120 };

/** Franja superior donde Eevee vuelve al Claro de Eevee. */
export const LAGOON_NORTH_EXIT = {
  minX: 146,
  maxX: 214,
  triggerY: 22,
};

/** Piedras de paso (stepping stones) desde la orilla norte hacia las dos islas. */
export const STEPPING_STONES: SteppingStone[] = [
  // Tramo norte -> cruce central
  { x: 180, y: 58, rx: 14, ry: 9 },
  { x: 180, y: 76, rx: 14, ry: 9 },
  { x: 180, y: 94, rx: 14, ry: 9 },
  { x: 180, y: 112, rx: 15, ry: 10 },
  // Ramal hacia la isla este (anfitrión Mudkip)
  { x: 202, y: 116, rx: 14, ry: 9 },
  { x: 222, y: 120, rx: 14, ry: 9 },
  // Ramal hacia la isla oeste
  { x: 158, y: 116, rx: 14, ry: 9 },
  { x: 138, y: 122, rx: 14, ry: 9 },
  { x: 118, y: 126, rx: 14, ry: 9 },
];

/** Nenúfares grandes caminables que conectan el sur de ambas islas en arco. */
export const WALKABLE_LILYPADS: GiantLilypad[] = [
  { x: 102, y: 156, rx: 14, ry: 10 },
  { x: 128, y: 170, rx: 14, ry: 10, hasFlower: true },
  { x: 156, y: 176, rx: 15, ry: 10 },
  { x: 186, y: 178, rx: 15, ry: 10 },
  { x: 216, y: 172, rx: 14, ry: 10, hasFlower: true },
  { x: 242, y: 156, rx: 14, ry: 10 },
];

/** Islas de tierra/hierba dentro de la laguna. */
export const LAGOON_ISLANDS: EllipseZone[] = [
  // Isla este (Mudkip anfitrión)
  { cx: 256, cy: 126, rx: 36, ry: 24 },
  // Isla oeste (jardín con flores y descanso)
  { cx: 92, cy: 130, rx: 32, ry: 22 },
];

/** Zonas de tierra firme caminables (orilla norte y bordes laterales suaves). */
const WALKABLE_RECTS: RectZone[] = [
  // Orilla norte completa (donde llega el sendero desde el Claro)
  { x: 16, y: 12, w: 328, h: 40 },
  // Sendero central norte más amplio
  { x: 150, y: 6, w: 60, h: 52 },
  // Pequeña península noroeste
  { x: 14, y: 40, w: 36, h: 50 },
  // Pequeña península noreste
  { x: 310, y: 40, w: 36, h: 50 },
];

/** Zonas de agua donde nadan los Mudkips libres (evitando islas y puentes). */
export interface SwimmerZone {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  startX: number;
  startY: number;
}

export const SWIMMER_ZONES: SwimmerZone[] = [
  { id: 'swim-nw', minX: 64, maxX: 150, minY: 66, maxY: 96, startX: 106, startY: 80 },
  { id: 'swim-ne', minX: 212, maxX: 298, minY: 66, maxY: 92, startX: 260, startY: 78 },
  { id: 'swim-sw', minX: 34, maxX: 88, minY: 166, maxY: 196, startX: 60, startY: 182 },
  { id: 'swim-se', minX: 274, maxX: 326, minY: 162, maxY: 196, startX: 300, startY: 180 },
];

/** Props decorativos y con colisión en las orillas e islas de la laguna. */
export const LAGOON_PROPS: LagoonProp[] = [
  // Arbolitos en las esquinas superiores
  { id: 'lag-oak-nw', kind: 'oak', x: 32, y: 34, collideRx: 9, collideRy: 5 },
  { id: 'lag-pine-nw', kind: 'pine', x: 84, y: 28, collideRx: 8, collideRy: 5 },
  { id: 'lag-pine-ne', kind: 'pine', x: 276, y: 28, collideRx: 8, collideRy: 5 },
  { id: 'lag-oak-ne', kind: 'oak', x: 328, y: 34, collideRx: 9, collideRy: 5 },
  // Arbustos en las esquinas laterales
  { id: 'lag-bush-w', kind: 'berry-bush', x: 26, y: 78, collideRx: 10, collideRy: 5 },
  { id: 'lag-bush-e', kind: 'rose-bush-pink', x: 334, y: 78, collideRx: 10, collideRy: 5 },
  // Rocas y juncos junto al agua
  { id: 'lag-rock-nw', kind: 'rock', x: 124, y: 40, collideRx: 7, collideRy: 4 },
  { id: 'lag-rock-ne', kind: 'rock', x: 236, y: 40, collideRx: 7, collideRy: 4 },
  { id: 'lag-rock-iw', kind: 'rock', x: 74, y: 124, collideRx: 6, collideRy: 4 },
  { id: 'lag-reeds-1', kind: 'reeds', x: 48, y: 102, collideRx: 0, collideRy: 0 },
  { id: 'lag-reeds-2', kind: 'reeds', x: 312, y: 104, collideRx: 0, collideRy: 0 },
  { id: 'lag-reeds-3', kind: 'reeds', x: 34, y: 206, collideRx: 0, collideRy: 0 },
  { id: 'lag-reeds-4', kind: 'reeds', x: 326, y: 206, collideRx: 0, collideRy: 0 },
  { id: 'lag-reeds-5', kind: 'reeds', x: 158, y: 206, collideRx: 0, collideRy: 0 },
  { id: 'lag-reeds-6', kind: 'reeds', x: 212, y: 206, collideRx: 0, collideRy: 0 },
];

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

function drawLotusFlower(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#db2777';
  ctx.fillRect(x - 2, y, 5, 2);
  ctx.fillRect(x - 1, y - 2, 3, 4);
  ctx.fillStyle = '#f9a8d4';
  ctx.fillRect(x - 1, y - 1, 3, 2);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(x, y, 1, 1);
}

function drawTinyFlower(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  petal: string,
  center: string
) {
  ctx.fillStyle = '#245c27';
  ctx.fillRect(fx, fy + 2, 2, 2);
  ctx.fillStyle = petal;
  ctx.fillRect(fx - 1, fy, 1, 1);
  ctx.fillRect(fx + 2, fy, 1, 1);
  ctx.fillRect(fx, fy - 1, 2, 1);
  ctx.fillRect(fx, fy + 1, 2, 1);
  ctx.fillStyle = center;
  ctx.fillRect(fx, fy, 2, 1);
}

function drawLilypad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hasFlower?: boolean
) {
  // Sombra sutil en el agua
  drawPixelEllipse(ctx, cx + 1, cy + 2, rx, ry, 'rgba(12, 74, 110, 0.4)');
  // Contorno verde oscuro
  drawPixelEllipse(ctx, cx, cy, rx, ry, '#14532d');
  // Cuerpo verde vivo
  drawPixelEllipse(ctx, cx, cy, rx - 1, ry - 1, '#22c55e');
  // Brillo superior
  drawPixelEllipse(ctx, cx - 2, cy - 2, Math.max(3, rx - 5), Math.max(2, ry - 4), '#4ade80');
  // Nervaduras
  ctx.fillStyle = '#15803d';
  ctx.fillRect(cx - rx + 3, cy, rx * 2 - 6, 1);
  ctx.fillRect(cx, cy - ry + 3, 1, ry * 2 - 6);
  // Muesca característica del nenúfar
  ctx.fillStyle = '#2b82b8';
  ctx.fillRect(cx + rx - 5, cy - 1, 6, 3);
  ctx.fillRect(cx + rx - 3, cy - 2, 4, 5);

  if (hasFlower) {
    drawLotusFlower(ctx, cx - 4, cy - 3);
  }
}

function drawSteppingStone(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
) {
  // Espuma/sombra alrededor en el agua
  drawPixelEllipse(ctx, cx, cy + 2, rx + 1, ry + 1, 'rgba(12, 74, 110, 0.45)');
  // Borde piedra oscura
  drawPixelEllipse(ctx, cx, cy, rx, ry, '#475569');
  // Cuerpo piedra gris cálido
  drawPixelEllipse(ctx, cx, cy - 1, rx - 1, ry - 1, '#94a3b8');
  // Cara superior iluminada
  drawPixelEllipse(ctx, cx - 1, cy - 2, Math.max(3, rx - 4), Math.max(2, ry - 3), '#cbd5e1');
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - 4, cy - 4, 5, 2);
}

/** Genera el fondo pixel art de la Laguna de Mudkip (orillas, agua, islas, piedras y nenúfares). */
export function createLagoonGroundCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // 1. Base de agua azul cristalina profunda
  ctx.fillStyle = '#1d6fa5';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Aguas medias y claras concéntricas
  drawPixelEllipse(ctx, 180, 128, 166, 86, '#2b82b8');
  drawPixelEllipse(ctx, 180, 128, 138, 68, '#3898cf');

  // 2. Orillas verdes de tierra/hierba en los bordes y esquinas
  // Orilla norte principal
  ctx.fillStyle = '#b99764';
  ctx.fillRect(0, 0, WORLD_WIDTH, 52);
  ctx.fillStyle = '#4e9a45';
  ctx.fillRect(0, 0, WORLD_WIDTH, 48);

  // Esquinas y franjas laterales
  ctx.fillStyle = '#b99764';
  ctx.fillRect(0, 42, 48, 52);
  ctx.fillRect(WORLD_WIDTH - 48, 42, 48, 52);
  ctx.fillStyle = '#4e9a45';
  ctx.fillRect(0, 40, 44, 48);
  ctx.fillRect(WORLD_WIDTH - 44, 40, 44, 48);

  // Bordes inferiores decorativos (esquinas sur)
  drawPixelEllipse(ctx, 18, 212, 34, 18, '#b99764');
  drawPixelEllipse(ctx, 18, 212, 30, 14, '#4e9a45');
  drawPixelEllipse(ctx, WORLD_WIDTH - 18, 212, 34, 18, '#b99764');
  drawPixelEllipse(ctx, WORLD_WIDTH - 18, 212, 30, 14, '#4e9a45');
  // Franja sur fina
  ctx.fillStyle = '#b99764';
  ctx.fillRect(0, WORLD_HEIGHT - 10, WORLD_WIDTH, 10);
  ctx.fillStyle = '#448b3c';
  ctx.fillRect(0, WORLD_HEIGHT - 7, WORLD_WIDTH, 7);

  // Textura pixelada en la hierba norte
  for (let y = 0; y < 86; y += 4) {
    for (let x = 0; x < WORLD_WIDTH; x += 4) {
      if (y > 46 && x > 42 && x < WORLD_WIDTH - 42) continue;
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

  // 3. Sendero de tierra entrando desde el Claro de Eevee (norte centro)
  ctx.fillStyle = '#9c7848';
  ctx.fillRect(166, 0, 28, 52);
  ctx.fillStyle = '#cfa972';
  ctx.fillRect(170, 0, 20, 50);
  for (let py = 4; py < 48; py += 6) {
    ctx.fillStyle = '#dfb984';
    ctx.fillRect(174 + (py % 5), py, 4, 2);
    ctx.fillStyle = '#8b683b';
    ctx.fillRect(172 + ((py * 3) % 10), py + 3, 2, 2);
  }

  // 4. Islas dentro de la laguna (orilla arenosa + hierba fresca)
  for (const isl of LAGOON_ISLANDS) {
    drawPixelEllipse(ctx, isl.cx, isl.cy + 2, isl.rx + 4, isl.ry + 3, '#67c3e6');
    drawPixelEllipse(ctx, isl.cx, isl.cy, isl.rx + 2, isl.ry + 2, '#c8a870');
    drawPixelEllipse(ctx, isl.cx, isl.cy - 1, isl.rx - 2, isl.ry - 2, '#4e9a45');
    drawPixelEllipse(ctx, isl.cx - 2, isl.cy - 3, isl.rx - 9, isl.ry - 7, '#5cab50');
  }

  // 5. Caminos de piedras (stepping stones)
  for (const stone of STEPPING_STONES) {
    drawSteppingStone(ctx, stone.x, stone.y, stone.rx, stone.ry);
  }

  // 6. Nenúfares caminables del puente sur
  for (const pad of WALKABLE_LILYPADS) {
    drawLilypad(ctx, pad.x, pad.y, pad.rx, pad.ry, pad.hasFlower);
  }

  // 7. Pequeños nenúfares y flores de loto decorativos en el agua
  const decorPads: [number, number, number, number, boolean][] = [
    [54, 146, 8, 6, true],
    [142, 74, 7, 5, false],
    [224, 72, 8, 6, true],
    [304, 134, 8, 6, false],
    [282, 190, 7, 5, true],
    [82, 194, 7, 5, false],
  ];
  for (const [px, py, rx, ry, fl] of decorPads) {
    drawLilypad(ctx, px, py, rx, ry, fl);
  }

  // 8. Flores en las orillas e islas
  const flowers: [number, number, string, string][] = [
    [62, 34, '#fde047', '#d97706'],
    [110, 32, '#ffffff', '#f59e0b'],
    [138, 24, '#60a5fa', '#fef08a'],
    [222, 24, '#f472b6', '#fef08a'],
    [252, 34, '#fde047', '#d97706'],
    [302, 36, '#ffffff', '#f59e0b'],
    [84, 118, '#fde047', '#d97706'],
    [104, 138, '#f472b6', '#fef08a'],
    [238, 114, '#ffffff', '#f59e0b'],
    [274, 134, '#fde047', '#d97706'],
  ];
  for (const [fx, fy, petal, center] of flowers) {
    drawTinyFlower(ctx, fx, fy, petal, center);
  }

  return canvas;
}

/** Dibuja una roca pixel art de orilla. */
export function renderLagoonRockSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 20;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  drawPixelEllipse(ctx, 10, 13, 8, 3, 'rgba(18, 42, 18, 0.32)');
  drawPixelEllipse(ctx, 10, 9, 7, 5, '#334155');
  drawPixelEllipse(ctx, 10, 8, 6, 4, '#64748b');
  drawPixelEllipse(ctx, 8, 7, 3, 2, '#94a3b8');
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(7, 5, 3, 1);
  return c;
}

/** Dibuja juncos de agua pixel art. */
export function renderReedsSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 18;
  c.height = 22;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  // Tallos verdes
  ctx.fillStyle = '#14532d';
  ctx.fillRect(4, 8, 2, 13);
  ctx.fillRect(9, 5, 2, 16);
  ctx.fillRect(13, 10, 2, 11);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(5, 9, 1, 11);
  ctx.fillRect(10, 6, 1, 14);
  ctx.fillRect(14, 11, 1, 9);
  // Espigas marrones
  ctx.fillStyle = '#78350f';
  ctx.fillRect(4, 4, 2, 5);
  ctx.fillRect(9, 2, 2, 5);
  ctx.fillRect(13, 6, 2, 4);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(4, 5, 1, 3);
  ctx.fillRect(9, 3, 1, 3);
  return c;
}

/** Comprueba si un punto (x, y) cae sobre tierra, isla, piedra o nenúfar caminable. */
export function isWalkableInLagoon(x: number, y: number): boolean {
  if (x < 16 || x > WORLD_WIDTH - 16 || y < 14 || y > WORLD_HEIGHT - 12) {
    return false;
  }

  for (const r of WALKABLE_RECTS) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return true;
    }
  }

  for (const isl of LAGOON_ISLANDS) {
    const dx = x - isl.cx;
    const dy = y - isl.cy;
    if ((dx * dx) / (isl.rx * isl.rx) + (dy * dy) / (isl.ry * isl.ry) <= 1) {
      return true;
    }
  }

  // Margen cómodo (+4 px) en piedras y nenúfares para cruzar sin atascarse
  for (const s of STEPPING_STONES) {
    const dx = x - s.x;
    const dy = y - s.y;
    const rx = s.rx + 4;
    const ry = s.ry + 4;
    if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
      return true;
    }
  }

  for (const p of WALKABLE_LILYPADS) {
    const dx = x - p.x;
    const dy = y - p.y;
    const rx = p.rx + 4;
    const ry = p.ry + 4;
    if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1) {
      return true;
    }
  }

  return false;
}

/** Comprueba colisión contra troncos/rocas de la laguna y el Mudkip anfitrión. */
function hitsLagoonObstacle(x: number, y: number): boolean {
  const eeveeRx = 5;
  const eeveeRy = 3.5;

  for (const prop of LAGOON_PROPS) {
    if (prop.collideRx <= 0 || prop.collideRy <= 0) continue;
    const rx = prop.collideRx + eeveeRx;
    const ry = prop.collideRy + eeveeRy;
    const dx = x - prop.x;
    const dy = y - (prop.y - 2);
    if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) < 1) {
      return true;
    }
  }

  // Colisión suave con el cuerpo del Mudkip anfitrión para no pisarlo
  const mdx = x - HOST_MUDKIP_POS.x;
  const mdy = y - (HOST_MUDKIP_POS.y - 2);
  if ((mdx * mdx) / (11 * 11) + (mdy * mdy) / (7 * 7) < 1) {
    return true;
  }

  return false;
}

/** Resuelve movimiento en la laguna deslizando suavemente por los bordes del agua y obstáculos. */
export function moveInLagoon(
  curX: number,
  curY: number,
  nextX: number,
  nextY: number
): { x: number; y: number } {
  const canMoveTo = (x: number, y: number) =>
    isWalkableInLagoon(x, y) && !hitsLagoonObstacle(x, y);

  if (canMoveTo(nextX, nextY)) {
    return { x: nextX, y: nextY };
  }
  // Deslizamiento en X
  if (canMoveTo(nextX, curY)) {
    return { x: nextX, y: curY };
  }
  // Deslizamiento en Y
  if (canMoveTo(curX, nextY)) {
    return { x: curX, y: nextY };
  }
  return { x: curX, y: curY };
}
