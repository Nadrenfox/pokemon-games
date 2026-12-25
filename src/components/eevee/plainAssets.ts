import { WORLD_HEIGHT, WORLD_WIDTH } from './forestAssets';

export { WORLD_HEIGHT, WORLD_WIDTH };

export type PlainPropKind = 'house' | 'banner' | 'mailbox' | 'stump' | 'rock';

export interface PlainProp {
  id: string;
  kind: PlainPropKind;
  x: number;
  y: number;
  collideRx: number;
  collideRy: number;
  collideOffsetY: number;
}

export interface PlainPond {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

/** Posición fija de Espeon (líder) delante de la puerta de la Casa de Eevee. */
export const ESPEON_POS = { x: 180, y: 120 };

/** Franja inferior del caminito de piedra donde Eevee vuelve al Claro de Eevee. */
export const PLAIN_SOUTH_EXIT = {
  minX: 150,
  maxX: 210,
  triggerY: WORLD_HEIGHT - 12,
};

/** Pequeño lago rodeado de piedras a la derecha de la llanura. */
export const PLAIN_POND: PlainPond = {
  cx: 294,
  cy: 132,
  rx: 32,
  ry: 20,
};

/** Objetos con Y-sorting y colisión en la Llanura de Eevee. */
export const PLAIN_PROPS: PlainProp[] = [
  // Casa de Eevee en el centro-norte
  {
    id: 'eevee-house',
    kind: 'house',
    x: 180,
    y: 100,
    collideRx: 30,
    collideRy: 18,
    collideOffsetY: -15,
  },
  // Banderín dorado y tocón a la izquierda de la casa
  {
    id: 'plain-banner',
    kind: 'banner',
    x: 118,
    y: 92,
    collideRx: 6,
    collideRy: 4,
    collideOffsetY: -2,
  },
  {
    id: 'plain-stump',
    kind: 'stump',
    x: 98,
    y: 108,
    collideRx: 7,
    collideRy: 4,
    collideOffsetY: -2,
  },
  // Buzón dorado con cola de Eevee junto al lado izquierdo del caminito
  {
    id: 'plain-mailbox',
    kind: 'mailbox',
    x: 150,
    y: 126,
    collideRx: 6,
    collideRy: 4,
    collideOffsetY: -2,
  },
  // Algunas rocas naturales en la pradera
  {
    id: 'plain-rock-nw',
    kind: 'rock',
    x: 44,
    y: 56,
    collideRx: 8,
    collideRy: 5,
    collideOffsetY: -2,
  },
  {
    id: 'plain-rock-ne',
    kind: 'rock',
    x: 318,
    y: 52,
    collideRx: 8,
    collideRy: 5,
    collideOffsetY: -2,
  },
  {
    id: 'plain-rock-sw',
    kind: 'rock',
    x: 48,
    y: 184,
    collideRx: 8,
    collideRy: 5,
    collideOffsetY: -2,
  },
  {
    id: 'plain-rock-se',
    kind: 'rock',
    x: 324,
    y: 192,
    collideRx: 8,
    collideRy: 5,
    collideOffsetY: -2,
  },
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
        ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
      }
    }
  }
}

/** Dibuja una flor pixel art de 4 pétalos en el suelo de la llanura. */
function drawMeadowFlower(
  ctx: CanvasRenderingContext2D,
  fx: number,
  fy: number,
  petal: string,
  center: string
) {
  ctx.fillStyle = '#2f7a2d';
  ctx.fillRect(fx, fy + 2, 2, 2);
  ctx.fillStyle = petal;
  ctx.fillRect(fx - 1, fy, 1, 1);
  ctx.fillRect(fx + 2, fy, 1, 1);
  ctx.fillRect(fx, fy - 1, 2, 1);
  ctx.fillRect(fx, fy + 1, 2, 1);
  ctx.fillStyle = center;
  ctx.fillRect(fx, fy, 2, 1);
}

/** Comprueba si una coordenada cae sobre el caminito, la casa o el lago para no pintar flores encima. */
function isOverPlainFeature(x: number, y: number): boolean {
  // Caminito de piedra central
  if (x >= 160 && x <= 200 && y >= 94) {
    return true;
  }
  // Base de la casa
  const hdx = x - 180;
  const hdy = y - 82;
  if ((hdx * hdx) / (44 * 44) + (hdy * hdy) / (30 * 30) <= 1) {
    return true;
  }
  // Lago y anillo de piedras
  const pdx = x - PLAIN_POND.cx;
  const pdy = y - PLAIN_POND.cy;
  if (
    (pdx * pdx) / ((PLAIN_POND.rx + 10) * (PLAIN_POND.rx + 10)) +
      (pdy * pdy) / ((PLAIN_POND.ry + 10) * (PLAIN_POND.ry + 10)) <=
    1
  ) {
    return true;
  }
  return false;
}

/** Genera el fondo pixel art de la Llanura de Eevee: pradera luminosa, caminito empedrado, lago y flores. */
export function createPlainGroundCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // 1. Base de pradera verde brillante y cálida (sin arbustos cuadrados en los bordes)
  ctx.fillStyle = '#62b24a';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Parches suaves de césped soleado para dar profundidad a la llanura
  const meadowPatches: [number, number, number, number, string][] = [
    [66, 62, 42, 22, '#71c056'],
    [292, 60, 44, 22, '#71c056'],
    [76, 152, 46, 26, '#71c056'],
    [244, 186, 44, 20, '#71c056'],
    [180, 106, 54, 26, '#6cb951'],
    [118, 118, 28, 16, '#58a341'],
    [324, 178, 28, 18, '#58a341'],
    [34, 112, 26, 22, '#58a341'],
  ];
  for (const [mx, my, rx, ry, col] of meadowPatches) {
    drawPixelEllipse(ctx, mx, my, rx, ry, col);
  }

  // Textura determinista de briznas de hierba pixelada
  for (let y = 0; y < WORLD_HEIGHT; y += 4) {
    for (let x = 0; x < WORLD_WIDTH; x += 4) {
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (h % 9 === 0) {
        ctx.fillStyle = '#55a03f';
        ctx.fillRect(x, y, 3, 2);
      } else if (h % 13 === 0) {
        ctx.fillStyle = '#80ce63';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // 2. Plazoleta de tierra suave delante de la Casa de Eevee
  drawPixelEllipse(ctx, 180, 104, 34, 13, '#b89660');
  drawPixelEllipse(ctx, 180, 104, 30, 10, '#d7ba84');

  // 3. Caminito de piedra empedrado desde la puerta hacia el borde sur
  ctx.fillStyle = '#a48352';
  ctx.fillRect(165, 102, 30, WORLD_HEIGHT - 102);
  ctx.fillStyle = '#cfb17c';
  ctx.fillRect(168, 102, 24, WORLD_HEIGHT - 102);

  // Piedras redondeadas del empedrado
  const cobbleRows = 14;
  for (let row = 0; row < cobbleRows; row++) {
    const py = 108 + row * 8;
    const offset = row % 2 === 0 ? 0 : 4;
    const stones = [
      { x: 171 + offset, rx: 4, ry: 3 },
      { x: 180 + (row % 2 === 0 ? 1 : -1), rx: 4, ry: 3 },
      { x: 189 - offset, rx: 4, ry: 3 },
    ];
    for (let i = 0; i < stones.length; i++) {
      const s = stones[i];
      drawPixelEllipse(ctx, s.x, py, s.rx, s.ry, '#6b655c');
      drawPixelEllipse(ctx, s.x, py, s.rx - 1, s.ry - 1, (row + i) % 2 === 0 ? '#c4bfb4' : '#b2aba0');
      ctx.fillStyle = '#e7e2d7';
      ctx.fillRect(s.x - 2, py - 1, 2, 1);
    }
  }

  // 4. Pequeño lago rodeado de piedras a la derecha
  // Sombra exterior y anillo de tierra húmeda
  drawPixelEllipse(ctx, PLAIN_POND.cx, PLAIN_POND.cy, PLAIN_POND.rx + 5, PLAIN_POND.ry + 5, '#4c8e3c');
  drawPixelEllipse(ctx, PLAIN_POND.cx, PLAIN_POND.cy, PLAIN_POND.rx + 3, PLAIN_POND.ry + 3, '#7b786e');

  // Agua cristalina en capas
  drawPixelEllipse(ctx, PLAIN_POND.cx, PLAIN_POND.cy, PLAIN_POND.rx, PLAIN_POND.ry, '#2979b5');
  drawPixelEllipse(
    ctx,
    PLAIN_POND.cx - 1,
    PLAIN_POND.cy - 1,
    PLAIN_POND.rx - 4,
    PLAIN_POND.ry - 3,
    '#459cd9'
  );
  drawPixelEllipse(
    ctx,
    PLAIN_POND.cx - 3,
    PLAIN_POND.cy - 3,
    PLAIN_POND.rx - 11,
    PLAIN_POND.ry - 8,
    '#6bc0f0'
  );

  // Piedras redondeadas rodeando todo el borde del lago
  const ringCount = 22;
  for (let i = 0; i < ringCount; i++) {
    const angle = (Math.PI * 2 * i) / ringCount;
    const sx = Math.round(PLAIN_POND.cx + Math.cos(angle) * (PLAIN_POND.rx + 2));
    const sy = Math.round(PLAIN_POND.cy + Math.sin(angle) * (PLAIN_POND.ry + 2));
    const rx = i % 3 === 0 ? 5 : 4;
    const ry = i % 2 === 0 ? 4 : 3;
    drawPixelEllipse(ctx, sx, sy + 1, rx, ry, '#475569');
    drawPixelEllipse(ctx, sx, sy, rx - 1, ry - 1, i % 2 === 0 ? '#94a3b8' : '#a8a29e');
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(sx - 2, sy - 1, 2, 1);
  }

  // 5. Muchas flores variadas repartidas por toda la llanura
  const flowerPalette: [string, string][] = [
    ['#fde047', '#d97706'], // amarillas
    ['#ffffff', '#f59e0b'], // blancas
    ['#f472b6', '#fef08a'], // rosadas
    ['#60a5fa', '#fef08a'], // azules
    ['#c084fc', '#fde047'], // violetas
  ];

  const flowerFields: { cx: number; cy: number; rx: number; ry: number; count: number; seed: number }[] = [
    { cx: 60, cy: 52, rx: 38, ry: 22, count: 20, seed: 13 },
    { cx: 120, cy: 48, rx: 24, ry: 18, count: 12, seed: 29 },
    { cx: 248, cy: 48, rx: 28, ry: 18, count: 14, seed: 41 },
    { cx: 312, cy: 62, rx: 32, ry: 22, count: 18, seed: 59 },
    { cx: 58, cy: 134, rx: 36, ry: 24, count: 20, seed: 73 },
    { cx: 126, cy: 156, rx: 26, ry: 20, count: 15, seed: 97 },
    { cx: 74, cy: 192, rx: 44, ry: 18, count: 18, seed: 113 },
    { cx: 232, cy: 174, rx: 28, ry: 20, count: 16, seed: 137 },
    { cx: 304, cy: 190, rx: 36, ry: 18, count: 16, seed: 151 },
  ];

  for (const field of flowerFields) {
    for (let i = 0; i < field.count; i++) {
      const h1 = (((i + 1) * 73856093) ^ (field.seed * 19349663)) >>> 0;
      const h2 = (((i + 5) * 83492791) ^ (field.seed * 2971215073)) >>> 0;
      const fx = Math.round(field.cx + ((h1 % 100) / 50 - 1) * field.rx);
      const fy = Math.round(field.cy + ((h2 % 100) / 50 - 1) * field.ry);
      if (fx < 10 || fx > WORLD_WIDTH - 10 || fy < 12 || fy > WORLD_HEIGHT - 10) continue;
      if (isOverPlainFeature(fx, fy)) continue;
      const [petal, center] = flowerPalette[(h1 + i) % flowerPalette.length];
      drawMeadowFlower(ctx, fx, fy, petal, center);
    }
  }

  return canvas;
}

export type PlainSpriteMap = Record<PlainPropKind, HTMLCanvasElement>;

/** Pre-renderiza todos los sprites pixel art de la Llanura de Eevee. */
export function createPlainPropSprites(): PlainSpriteMap {
  return {
    house: renderEeveeHouseSprite(),
    banner: renderGoldenBannerSprite(),
    mailbox: renderEeveeMailboxSprite(),
    stump: renderPlainStumpSprite(),
    rock: renderPlainRockSprite(),
  };
}

/**
 * Casa de Eevee inspirada en Pokémon Mundo Misterioso (~76x72 px lógicos):
 * cúpula dorada/marrón con mechón superior, dos grandes orejas puntiagudas con
 * franjas oscuras, collar crema de troncos/piedras, dos ojos/ventanas con cruz
 * amarilla brillante, puerta/boca oscura y hojitas decorativas.
 */
function renderEeveeHouseSprite(): HTMLCanvasElement {
  const w = 78;
  const h = 74;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const cx = 39;

  // Sombra amplia en la base
  drawPixelEllipse(ctx, cx, 67, 34, 7, 'rgba(20, 48, 18, 0.34)');

  // --- DOS GRANDES OREJAS PUNTIAGUDAS DE EEVEE ---
  // Oreja izquierda (inclinada arriba-izquierda)
  for (let t = 0; t <= 28; t++) {
    const px = Math.round(23 - t * 0.65);
    const py = Math.round(30 - t * 0.92);
    const halfW = Math.max(1, Math.round(7.5 * (1 - t / 31)));
    // Contorno oscuro
    ctx.fillStyle = '#4e2e14';
    ctx.fillRect(px - halfW - 1, py - 1, halfW * 2 + 2, 3);
    // Exterior marrón dorado
    ctx.fillStyle = t < 16 ? '#c68a46' : '#a86f32';
    ctx.fillRect(px - halfW, py, halfW * 2, 2);
    // Interior oscuro con franja sutil
    if (halfW >= 3 && t >= 4 && t <= 22) {
      ctx.fillStyle = t % 5 === 0 ? '#5c361b' : '#3a200f';
      ctx.fillRect(px - halfW + 2, py, (halfW - 2) * 2, 2);
    }
  }

  // Oreja derecha (inclinada arriba-derecha)
  for (let t = 0; t <= 28; t++) {
    const px = Math.round(55 + t * 0.65);
    const py = Math.round(30 - t * 0.92);
    const halfW = Math.max(1, Math.round(7.5 * (1 - t / 31)));
    ctx.fillStyle = '#4e2e14';
    ctx.fillRect(px - halfW - 1, py - 1, halfW * 2 + 2, 3);
    ctx.fillStyle = t < 16 ? '#c68a46' : '#a86f32';
    ctx.fillRect(px - halfW, py, halfW * 2, 2);
    if (halfW >= 3 && t >= 4 && t <= 22) {
      ctx.fillStyle = t % 5 === 0 ? '#5c361b' : '#3a200f';
      ctx.fillRect(px - halfW + 2, py, (halfW - 2) * 2, 2);
    }
  }

  // --- CÚPULA DORADA/MARRÓN PRINCIPAL ---
  // Contorno oscuro de la cúpula
  drawPixelEllipse(ctx, cx, 42, 29, 24, '#4e2e14');
  // Base marrón cálido
  drawPixelEllipse(ctx, cx, 42, 27, 22, '#9e6830');
  // Cuerpo dorado principal
  drawPixelEllipse(ctx, cx, 40, 25, 20, '#c68a46');
  // Iluminación superior de la cúpula
  drawPixelEllipse(ctx, cx - 2, 34, 18, 12, '#dfa35c');
  drawPixelEllipse(ctx, cx - 3, 29, 11, 6, '#edc07d');

  // Textura sutil de paja/tejas en la cúpula
  ctx.fillStyle = '#8b5724';
  for (let row = 0; row < 4; row++) {
    const ty = 28 + row * 6;
    for (let col = -3; col <= 3; col++) {
      const tx = cx + col * 6 + (row % 2 === 0 ? 0 : 3);
      if (Math.abs(tx - cx) < 22) {
        ctx.fillRect(tx, ty, 3, 1);
      }
    }
  }

  // Mechón superior característico de Eevee
  drawPixelEllipse(ctx, cx, 17, 7, 5, '#4e2e14');
  drawPixelEllipse(ctx, cx, 17, 6, 4, '#c68a46');
  drawPixelEllipse(ctx, cx - 1, 16, 4, 3, '#edc07d');
  ctx.fillStyle = '#4e2e14';
  ctx.fillRect(cx - 2, 11, 4, 3);
  ctx.fillStyle = '#dfa35c';
  ctx.fillRect(cx - 1, 12, 2, 2);

  // --- DOS VENTANAS / OJOS OSCUROS CON CRUZ AMARILLA BRILLANTE ---
  const eyes = [cx - 12, cx + 12];
  for (const ex of eyes) {
    // Marco marrón oscuro
    drawPixelEllipse(ctx, ex, 43, 6, 7, '#3b210e');
    // Interior oscuro cálido
    drawPixelEllipse(ctx, ex, 43, 5, 6, '#1f140d');
    // Resplandor interior cálido
    drawPixelEllipse(ctx, ex, 43, 4, 4, '#713f12');
    // Cruz amarilla brillante de ventana
    ctx.fillStyle = '#facc15';
    ctx.fillRect(ex - 4, 42, 9, 2);
    ctx.fillRect(ex - 1, 38, 2, 10);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(ex - 3, 42, 7, 1);
    ctx.fillRect(ex, 39, 1, 8);
  }

  // Pequeña nariz decorativa entre los ojos
  ctx.fillStyle = '#3b210e';
  ctx.fillRect(cx - 2, 49, 4, 2);
  ctx.fillStyle = '#784821';
  ctx.fillRect(cx - 1, 49, 2, 1);

  // --- COLLAR CREMA DE TRONCOS / PIEDRAS RODEANDO LA BASE ---
  const collarPuffs: [number, number, number, number][] = [
    [13, 55, 8, 7],
    [20, 60, 9, 7],
    [29, 63, 9, 7],
    [49, 63, 9, 7],
    [58, 60, 9, 7],
    [65, 55, 8, 7],
  ];
  for (const [px, py, rx, ry] of collarPuffs) {
    drawPixelEllipse(ctx, px, py, rx + 1, ry + 1, '#5e4020');
    drawPixelEllipse(ctx, px, py, rx, ry, '#dec79b');
    drawPixelEllipse(ctx, px - 1, py - 2, Math.max(3, rx - 3), Math.max(2, ry - 3), '#f6ead0');
    // Anillo sutil de tronco/piedra
    ctx.fillStyle = '#b49464';
    ctx.fillRect(px - 2, py + 1, 4, 1);
  }

  // --- PUERTA / BOCA OSCURA EN EL CENTRO INFERIOR ---
  // Arco exterior de madera
  drawPixelEllipse(ctx, cx, 59, 9, 9, '#4e2e14');
  ctx.fillRect(cx - 9, 59, 18, 9);
  // Interior oscuro de la entrada
  drawPixelEllipse(ctx, cx, 60, 7, 7, '#1d120a');
  ctx.fillRect(cx - 7, 60, 14, 8);
  // Luz cálida suave en el fondo de la puerta
  ctx.fillStyle = '#3b2313';
  ctx.fillRect(cx - 5, 62, 10, 5);
  // Umbral de madera/piedra
  ctx.fillStyle = '#9c7848';
  ctx.fillRect(cx - 8, 67, 16, 2);
  ctx.fillStyle = '#d6b47e';
  ctx.fillRect(cx - 7, 67, 14, 1);

  // --- HOJITAS DECORATIVAS EN EL TECHO Y COLLAR ---
  const leaves: [number, number][] = [
    [16, 35],
    [60, 35],
    [24, 54],
    [52, 54],
    [39, 23],
  ];
  for (const [lx, ly] of leaves) {
    ctx.fillStyle = '#166534';
    ctx.fillRect(lx - 2, ly, 5, 2);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(lx - 1, ly - 1, 3, 2);
  }

  return c;
}

/** Banderín dorado con asta de madera (a la izquierda de la Casa de Eevee). */
function renderGoldenBannerSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 34;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Sombra base
  drawPixelEllipse(ctx, 10, 31, 6, 2, 'rgba(20, 48, 18, 0.34)');

  // Asta de madera
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(8, 5, 4, 26);
  ctx.fillStyle = '#8b5734';
  ctx.fillRect(9, 6, 2, 24);
  // Remate superior dorado
  ctx.fillStyle = '#854d0e';
  ctx.fillRect(7, 2, 6, 4);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(8, 3, 4, 2);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(9, 3, 1, 1);

  // Banderín dorado ondeando a la derecha
  ctx.fillStyle = '#854d0e';
  ctx.fillRect(11, 7, 11, 10);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(12, 8, 9, 8);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(12, 8, 7, 4);
  // Muesca triangular en la punta del banderín
  ctx.clearRect(20, 10, 2, 4);
  // Emblema pequeño (huellita/estrella)
  ctx.fillStyle = '#92400e';
  ctx.fillRect(14, 10, 3, 3);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(15, 11, 1, 1);

  return c;
}

/** Buzón dorado con cola esponjosa de Eevee junto al caminito. */
function renderEeveeMailboxSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 22;
  c.height = 28;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Sombra
  drawPixelEllipse(ctx, 11, 25, 6, 2, 'rgba(20, 48, 18, 0.34)');

  // Poste
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(9, 14, 4, 11);
  ctx.fillStyle = '#8b5734';
  ctx.fillRect(10, 14, 2, 10);

  // Cola de Eevee sobresaliendo detrás a la izquierda
  drawPixelEllipse(ctx, 5, 11, 4, 5, '#4e2e14');
  drawPixelEllipse(ctx, 5, 11, 3, 4, '#b87b3b');
  drawPixelEllipse(ctx, 4, 8, 2, 2, '#f6ead0');

  // Caja dorada del buzón
  ctx.fillStyle = '#78350f';
  ctx.fillRect(6, 5, 12, 10);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(7, 6, 10, 8);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(7, 6, 10, 3);
  // Ranura de cartas
  ctx.fillStyle = '#451a03';
  ctx.fillRect(10, 10, 6, 2);
  // Banderita roja lateral
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(17, 7, 2, 5);
  ctx.fillStyle = '#fca5a5';
  ctx.fillRect(17, 7, 1, 2);

  return c;
}

/** Tocón de madera a la izquierda de la casa. */
function renderPlainStumpSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 22;
  c.height = 18;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawPixelEllipse(ctx, 11, 14, 8, 3, 'rgba(20, 48, 18, 0.34)');
  ctx.fillStyle = '#4a2c18';
  ctx.fillRect(5, 6, 12, 8);
  ctx.fillStyle = '#754627';
  ctx.fillRect(6, 7, 10, 6);
  ctx.fillStyle = '#8b5734';
  ctx.fillRect(7, 8, 3, 4);
  drawPixelEllipse(ctx, 11, 6, 6, 3, '#4a2c18');
  drawPixelEllipse(ctx, 11, 6, 5, 2, '#e2be86');
  ctx.fillStyle = '#b6854d';
  ctx.fillRect(10, 6, 2, 1);

  return c;
}

/** Roca pixel art natural para la llanura. */
function renderPlainRockSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 22;
  c.height = 18;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  drawPixelEllipse(ctx, 11, 14, 9, 3, 'rgba(20, 48, 18, 0.32)');
  drawPixelEllipse(ctx, 11, 10, 8, 5, '#475569');
  drawPixelEllipse(ctx, 11, 9, 7, 4, '#8b95a5');
  drawPixelEllipse(ctx, 9, 8, 4, 2, '#cbd5e1');
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(8, 6, 3, 1);

  return c;
}

/** Comprueba si una posición (x, y) es válida y libre de obstáculos en la Llanura de Eevee. */
export function isWalkableInPlain(
  x: number,
  y: number,
  collideEspeon = true
): boolean {
  if (x < 14 || x > WORLD_WIDTH - 14 || y < 18 || y > WORLD_HEIGHT - 10) {
    return false;
  }

  const bodyRx = 6;
  const bodyRy = 4;

  // Colisión con props (casa, banderín, buzón, tocón, rocas)
  for (const prop of PLAIN_PROPS) {
    const cy = prop.y + prop.collideOffsetY;
    const rx = prop.collideRx + bodyRx;
    const ry = prop.collideRy + bodyRy;
    const dx = x - prop.x;
    const dy = y - cy;
    if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) < 1) {
      return false;
    }
  }

  // Colisión con el pequeño lago rodeado de piedras
  const pondRx = PLAIN_POND.rx + bodyRx + 2;
  const pondRy = PLAIN_POND.ry + bodyRy + 2;
  const pdx = x - PLAIN_POND.cx;
  const pdy = y - PLAIN_POND.cy;
  if ((pdx * pdx) / (pondRx * pondRx) + (pdy * pdy) / (pondRy * pondRy) < 1) {
    return false;
  }

  // Colisión suave con Espeon (líder)
  if (collideEspeon) {
    const edx = x - ESPEON_POS.x;
    const edy = y - (ESPEON_POS.y - 2);
    if ((edx * edx) / (11 * 11) + (edy * edy) / (7 * 7) < 1) {
      return false;
    }
  }

  return true;
}

/** Resuelve movimiento en la Llanura de Eevee deslizando suavemente por obstáculos y bordes. */
export function moveInPlain(
  curX: number,
  curY: number,
  nextX: number,
  nextY: number,
  collideEspeon = true
): { x: number; y: number } {
  if (isWalkableInPlain(nextX, nextY, collideEspeon)) {
    return { x: nextX, y: nextY };
  }
  if (isWalkableInPlain(nextX, curY, collideEspeon)) {
    return { x: nextX, y: curY };
  }
  if (isWalkableInPlain(curX, nextY, collideEspeon)) {
    return { x: curX, y: nextY };
  }
  return { x: curX, y: curY };
}
