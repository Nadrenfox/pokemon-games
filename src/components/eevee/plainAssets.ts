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

  // 2. Halo de césped claro soleado rodeando la Casa de Eevee (estilo PMD)
  drawPixelEllipse(ctx, 180, 92, 82, 42, '#86cd5b');
  drawPixelEllipse(ctx, 180, 92, 68, 34, '#c9e88d');
  drawPixelEllipse(ctx, 180, 91, 52, 25, '#d9f09f');
  // Detalles orgánicos en el borde del halo soleado
  const haloTufts: [number, number, number, number, string][] = [
    [122, 84, 14, 8, '#c9e88d'],
    [238, 86, 14, 8, '#c9e88d'],
    [146, 114, 16, 7, '#c9e88d'],
    [214, 114, 16, 7, '#c9e88d'],
    [180, 66, 28, 10, '#d9f09f'],
  ];
  for (const [hx, hy, rx, ry, col] of haloTufts) {
    drawPixelEllipse(ctx, hx, hy, rx, ry, col);
  }

  // 3. Caminito de piedra unido (adoquinado crema/beige claro con juntas sutiles gris arena)
  // Plazoleta semicircular frente a la puerta conectada al caminito
  drawPixelEllipse(ctx, 180, 102, 24, 10, '#8f856f');
  drawPixelEllipse(ctx, 180, 102, 22, 8, '#a69b84');

  // Fondo de juntas arena del camino principal hasta el borde sur
  ctx.fillStyle = '#8f856f';
  ctx.fillRect(164, 102, 32, WORLD_HEIGHT - 102);
  ctx.fillStyle = '#a69b84';
  ctx.fillRect(165, 102, 30, WORLD_HEIGHT - 102);

  // Dibuja una baldosa irregular de piedra crema/beige con bisel suave
  const drawFlagstone = (
    x: number,
    y: number,
    w: number,
    h: number,
    toneIdx: number
  ) => {
    const fills = ['#efe5cf', '#e6dac0', '#dfd2b5', '#f3ead6'];
    const fill = fills[toneIdx % fills.length];
    // Cuerpo interior dejando 1px de junta gris arena alrededor
    ctx.fillStyle = fill;
    ctx.fillRect(x + 1, y, w - 2, h);
    ctx.fillRect(x, y + 1, w, h - 2);
    // Brillo superior cálido
    ctx.fillStyle = '#faf4e6';
    ctx.fillRect(x + 1, y, Math.max(1, w - 3), 1);
    // Sombra inferior sutil
    ctx.fillStyle = '#c8ba9d';
    ctx.fillRect(x + 1, y + h - 1, Math.max(1, w - 2), 1);
  };

  // Baldosas de la plazoleta frontal de la casa
  const plazaStones: [number, number, number, number, number][] = [
    [162, 97, 8, 5, 0],
    [171, 96, 9, 5, 1],
    [181, 96, 9, 5, 3],
    [191, 97, 7, 5, 2],
    [159, 103, 7, 4, 2],
    [194, 103, 7, 4, 0],
  ];
  for (const [sx, sy, sw, sh, t] of plazaStones) {
    drawFlagstone(sx, sy, sw, sh, t);
  }

  // Filas alternadas de adoquines unidos a lo largo de todo el caminito sur
  const rowPatterns: [number, number][] = [
    [166, 9],
    [176, 9],
    [186, 8],
  ];
  const altPatterns: [number, number][] = [
    [166, 6],
    [173, 10],
    [184, 10],
  ];
  const rowHeight = 6;
  let rowIndex = 0;
  for (let py = 103; py < WORLD_HEIGHT; py += rowHeight) {
    const pattern = rowIndex % 2 === 0 ? rowPatterns : altPatterns;
    for (let i = 0; i < pattern.length; i++) {
      const [bx, bw] = pattern[i];
      const jitter = ((rowIndex * 7 + i * 3) % 3) - 1;
      const sx = bx + (i === 0 ? 0 : jitter);
      const sw = Math.max(5, bw - (i === 0 ? 0 : Math.abs(jitter)));
      drawFlagstone(sx, py, sw, rowHeight - 1, rowIndex + i * 2);
    }
    rowIndex++;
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
 * Casa de Eevee fiel al estilo clásico de Pokémon Mundo Misterioso (~82x84 px lógicos):
 * paleta cálida dorada/ámbar con sombreado curvo, orejas altas y ovaladas con franjas
 * horizontales de madera/bambú y hojitas verdes, mechones puntiagudos de paja dorada,
 * ojos/ventanas ovalados altos con cruz amarilla nítida, collar crema unido en herradura
 * con brotes verdes y florecitas blancas, y puerta en arco con umbral de madera cálida.
 */
function renderEeveeHouseSprite(): HTMLCanvasElement {
  const w = 82;
  const h = 84;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const cx = 41;

  // Sombra suave proyectada sobre el césped soleado
  drawPixelEllipse(ctx, cx, 77, 34, 6, 'rgba(52, 84, 30, 0.30)');

  // --- OREJAS ALTAS, VERTICALES Y LIGERAMENTE CURVAS/OVALADAS ---
  const drawEeveeEar = (side: -1 | 1) => {
    const totalSteps = 31;
    // Primero contorno exterior oscuro
    for (let t = 0; t <= totalSteps; t++) {
      const u = t / totalSteps; // 0 = base en la cúpula, 1 = punta superior
      // Curva vertical suave, apenas inclinada hacia afuera
      const curveX = side * (13 + Math.sin(u * Math.PI * 0.72) * 8.5 + u * 2.5);
      const px = Math.round(cx + curveX);
      const py = Math.round(35 - t * 1.0);
      // Perfil ovalado más ancho en la zona media y afinado en punta
      const profile = Math.sin(Math.pow(u, 0.78) * Math.PI);
      const halfW = Math.max(1, Math.round(1.5 + profile * 5.8));

      ctx.fillStyle = '#5c330c';
      ctx.fillRect(px - halfW - 1, py - 1, halfW * 2 + 2, 3);
    }

    // Relleno dorado exterior + interior oscuro con franjas horizontales de madera/bambú
    for (let t = 0; t <= totalSteps; t++) {
      const u = t / totalSteps;
      const curveX = side * (13 + Math.sin(u * Math.PI * 0.72) * 8.5 + u * 2.5);
      const px = Math.round(cx + curveX);
      const py = Math.round(35 - t * 1.0);
      const profile = Math.sin(Math.pow(u, 0.78) * Math.PI);
      const halfW = Math.max(1, Math.round(1.5 + profile * 5.8));

      // Exterior dorado/ámbar cálido
      ctx.fillStyle = u > 0.55 ? '#eab308' : '#ca8a04';
      ctx.fillRect(px - halfW, py, halfW * 2, 2);

      // Brillo dorado en el borde exterior iluminado
      ctx.fillStyle = '#fef08a';
      if (side === -1) {
        ctx.fillRect(px - halfW, py, 1, 1);
      } else {
        ctx.fillRect(px + halfW - 1, py, 1, 1);
      }

      // Interior oscuro de la oreja con franjas horizontales de madera/bambú doradas
      if (halfW >= 3 && t >= 4 && t <= totalSteps - 5) {
        const innerHalf = halfW - 2;
        const isBambooStripe = t % 5 === 0 || t % 5 === 1;
        if (isBambooStripe) {
          ctx.fillStyle = t % 5 === 0 ? '#eab308' : '#a16207';
        } else {
          ctx.fillStyle = '#291a10';
        }
        ctx.fillRect(px - innerHalf, py, innerHalf * 2, 1);
      }
    }

    // Par de hojitas verdes en el borde exterior de cada oreja
    const leafPositions: [number, number][] = [
      [cx + side * 26, 17],
      [cx + side * 28, 24],
    ];
    for (const [lx, ly] of leafPositions) {
      ctx.fillStyle = '#166534';
      ctx.fillRect(lx - 2, ly, 5, 3);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(lx - 1, ly, 3, 2);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(lx + (side === -1 ? -1 : 0), ly, 2, 1);
    }
  };

  drawEeveeEar(-1);
  drawEeveeEar(1);

  // --- CÚPULA PRINCIPAL CON DEGRADADO CURVO DORADO/ÁMBAR ---
  const domeCx = cx;
  const domeCy = 50;
  const domeRx = 28;
  const domeRy = 23;

  // Contorno cálido oscuro de la cúpula
  drawPixelEllipse(ctx, domeCx, domeCy, domeRx + 1, domeRy + 1, '#5c330c');

  // Sombreado curvo píxel a píxel siguiendo la forma ovalada de la cúpula
  for (let dy = -domeRy; dy <= domeRy; dy++) {
    for (let dx = -domeRx; dx <= domeRx; dx++) {
      const nx = dx / domeRx;
      const ny = dy / domeRy;
      const r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;

      // Distancia al foco de luz solar curvo (arriba-izquierda)
      const lx = nx + 0.16;
      const ly = ny + 0.42;
      const lightDist = Math.sqrt(lx * lx * 0.85 + ly * ly * 1.15);

      let color = '#ca8a04';
      if (lightDist < 0.34) {
        color = '#fef08a';
      } else if (lightDist < 0.62) {
        color = '#eab308';
      } else if (lightDist < 0.96) {
        color = '#ca8a04';
      } else if (lightDist < 1.24) {
        color = '#a16207';
      } else {
        color = '#713f12';
      }

      // Textura sutil de paja siguiendo arcos curvos (no líneas rectas horizontales)
      const arcBand = Math.floor(Math.sqrt(nx * nx * 0.7 + (ny + 0.55) * (ny + 0.55)) * 11);
      const angleHash = ((dx * 17 + dy * 31 + arcBand * 13) & 15);
      if (r2 < 0.88 && dy < 12 && angleHash === 0 && lightDist >= 0.38 && lightDist < 1.18) {
        color = lightDist < 0.78 ? '#ca8a04' : '#713f12';
      }

      ctx.fillStyle = color;
      ctx.fillRect(domeCx + dx, domeCy + dy, 1, 1);
    }
  }

  // --- MECHÓN SUPERIOR PUNTIAGUDO (ESTRELLA DE PAJA DORADA) ---
  const drawTuftSpike = (
    baseX: number,
    baseY: number,
    tipX: number,
    tipY: number,
    baseHalfW: number
  ) => {
    const steps = Math.max(Math.abs(tipX - baseX), Math.abs(tipY - baseY), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(baseX + (tipX - baseX) * t);
      const y = Math.round(baseY + (tipY - baseY) * t);
      const hw = Math.max(0, Math.round(baseHalfW * (1 - t)));
      ctx.fillStyle = '#713f12';
      ctx.fillRect(x - hw - 1, y - 1, hw * 2 + 3, 3);
    }
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(baseX + (tipX - baseX) * t);
      const y = Math.round(baseY + (tipY - baseY) * t);
      const hw = Math.max(0, Math.round(baseHalfW * (1 - t)));
      ctx.fillStyle = t > 0.55 ? '#fef08a' : t > 0.25 ? '#eab308' : '#ca8a04';
      ctx.fillRect(x - hw, y, hw * 2 + 1, 2);
    }
  };

  // Tres puntas en estrella en la coronilla
  drawTuftSpike(cx - 4, 29, cx - 10, 21, 2);
  drawTuftSpike(cx + 4, 29, cx + 10, 21, 2);
  drawTuftSpike(cx, 28, cx, 15, 3);

  // Dos mechones laterales puntiagudos bajo las orejas
  drawTuftSpike(cx - 23, 41, cx - 32, 37, 2);
  drawTuftSpike(cx - 24, 46, cx - 33, 45, 2);
  drawTuftSpike(cx + 23, 41, cx + 32, 37, 2);
  drawTuftSpike(cx + 24, 46, cx + 33, 45, 2);

  // --- VENTANAS / OJOS: ÓVALOS VERTICALES ALTOS CON CRUZ DORADA NÍTIDA ---
  const eyeOffsets = [-11, 11];
  for (const offset of eyeOffsets) {
    const ex = cx + offset;
    const ey = 49;
    // Marco fino oscuro
    drawPixelEllipse(ctx, ex, ey, 6, 9, '#4a2508');
    // Interior ovalado oscuro alto
    drawPixelEllipse(ctx, ex, ey, 5, 8, '#1c1917');
    drawPixelEllipse(ctx, ex, ey, 4, 7, '#292524');
    // Cruz dorada/amarilla nítida
    ctx.fillStyle = '#eab308';
    ctx.fillRect(ex - 4, ey - 1, 9, 2);
    ctx.fillRect(ex - 1, ey - 7, 2, 15);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(ex - 4, ey - 1, 9, 1);
    ctx.fillRect(ex - 1, ey - 6, 1, 13);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(ex - 1, ey - 1, 2, 2);
  }

  // Pequeña nariz / hendidura encima de la puerta
  ctx.fillStyle = '#4a2508';
  ctx.fillRect(cx - 2, 56, 4, 2);
  ctx.fillRect(cx - 1, 58, 2, 1);
  ctx.fillStyle = '#713f12';
  ctx.fillRect(cx - 1, 56, 2, 1);

  // --- COLLAR CREMA EN HERRADURA ALREDEDOR DE LA BASE ---
  // Pétalos/mechones ovalados suaves bien juntos abrazando ambos lados de la puerta
  const collarPuffs: [number, number, number, number][] = [
    [13, 60, 7, 6],
    [17, 66, 8, 6],
    [23, 70, 8, 6],
    [30, 72, 7, 6],
    [52, 72, 7, 6],
    [59, 70, 8, 6],
    [65, 66, 8, 6],
    [69, 60, 7, 6],
  ];

  // Contorno cálido arena de toda la herradura
  for (const [px, py, rx, ry] of collarPuffs) {
    drawPixelEllipse(ctx, px, py, rx + 1, ry + 1, '#9c8f62');
  }
  // Base sombreada crema/arena
  for (const [px, py, rx, ry] of collarPuffs) {
    drawPixelEllipse(ctx, px, py, rx, ry, '#d6cba0');
  }
  // Cuerpo crema cálido y brillo superior suave
  for (const [px, py, rx, ry] of collarPuffs) {
    drawPixelEllipse(ctx, px, py - 1, Math.max(3, rx - 1), Math.max(3, ry - 1), '#f3ebc2');
    drawPixelEllipse(ctx, px - 1, py - 3, Math.max(2, rx - 3), Math.max(2, ry - 3), '#fef9c3');
  }

  // --- PUERTA EN ARCO OSCURO CON UMBRAL DE MADERA MARRÓN CÁLIDO ---
  // Marco fino de arco
  drawPixelEllipse(ctx, cx, 67, 9, 9, '#5c330c');
  ctx.fillRect(cx - 9, 67, 18, 10);
  // Interior oscuro profundo
  drawPixelEllipse(ctx, cx, 68, 8, 8, '#1c1917');
  ctx.fillRect(cx - 8, 68, 16, 9);
  drawPixelEllipse(ctx, cx, 68, 6, 6, '#292524');
  // Pequeño piso/umbral de madera marrón cálido adentro
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 8, 73, 16, 4);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(cx - 7, 74, 14, 3);
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(cx - 6, 74, 12, 1);
  // Vetas sutiles de tablas de madera en el umbral
  ctx.fillStyle = '#713f12';
  ctx.fillRect(cx - 3, 74, 1, 3);
  ctx.fillRect(cx + 2, 74, 1, 3);

  // --- PEQUEÑOS BROTES/HOJITAS VERDES ENTRE LOS MECHONES DEL COLLAR ---
  const collarSprouts: [number, number][] = [
    [15, 62],
    [22, 66],
    [30, 67],
    [52, 67],
    [60, 66],
    [67, 62],
  ];
  for (const [sx, sy] of collarSprouts) {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(sx - 2, sy, 4, 2);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(sx - 1, sy - 1, 3, 2);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillRect(sx, sy - 1, 1, 1);
  }

  // --- PAR DE FLORECITAS BLANCAS EN LA BASE IZQUIERDA JUNTO A LA PUERTA ---
  const doorFlowers: [number, number][] = [
    [26, 75],
    [31, 76],
  ];
  for (const [fx, fy] of doorFlowers) {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(fx, fy + 1, 1, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fx - 1, fy, 3, 1);
    ctx.fillRect(fx, fy - 1, 1, 3);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(fx, fy, 1, 1);
  }

  return c;
}

/** Banderín triangular amarillo/dorado con asta clara y alta (estilo PMD). */
function renderGoldenBannerSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 28;
  c.height = 40;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Sombra base
  drawPixelEllipse(ctx, 9, 37, 6, 2, 'rgba(52, 84, 30, 0.30)');

  // Asta clara y alta
  ctx.fillStyle = '#7c5832';
  ctx.fillRect(7, 5, 4, 32);
  ctx.fillStyle = '#d6b683';
  ctx.fillRect(8, 6, 2, 30);
  ctx.fillStyle = '#f3e0b8';
  ctx.fillRect(8, 6, 1, 29);

  // Remate superior dorado
  ctx.fillStyle = '#713f12';
  ctx.fillRect(6, 2, 6, 4);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(7, 3, 4, 2);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(7, 3, 2, 1);

  // Banderín triangular amarillo/dorado apuntando a la derecha
  const flagTop = 7;
  const flagHeight = 11; // 11 px de altura en el asta -> punta en el centro
  const flagLen = 15;
  const midRow = Math.floor(flagHeight / 2);

  for (let row = 0; row < flagHeight; row++) {
    const distFromMid = Math.abs(row - midRow);
    const span = Math.max(1, Math.round(flagLen * (1 - distFromMid / (midRow + 0.8))));
    const y = flagTop + row;

    // Contorno cálido dorado oscuro
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(10, y, span + 1, 1);

    // Relleno triangular amarillo/dorado con luz superior
    if (row > 0 && row < flagHeight - 1 && span > 2) {
      let col = '#eab308';
      if (row <= 3) col = '#fde047';
      else if (row >= flagHeight - 3) col = '#ca8a04';
      ctx.fillStyle = col;
      ctx.fillRect(11, y, span - 1, 1);
    }
  }
  // Brillo cálido cerca del asta
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(11, flagTop + 2, 5, 2);

  return c;
}

/** Buzón vertical amarillo dorado con ranura oscura y cola peluda de Eevee hacia arriba detrás. */
function renderEeveeMailboxSprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Sombra
  drawPixelEllipse(ctx, 12, 29, 6, 2, 'rgba(52, 84, 30, 0.30)');

  // --- COLA PELUDA DE EEVEE SOBRESALIENDO HACIA ARRIBA DETRÁS DEL BUZÓN ---
  // Base marrón dorado de la cola
  drawPixelEllipse(ctx, 12, 11, 5, 5, '#5c330c');
  drawPixelEllipse(ctx, 12, 11, 4, 4, '#a16207');
  drawPixelEllipse(ctx, 11, 10, 3, 3, '#ca8a04');

  // Punta crema esponjosa elevándose hacia arriba
  drawPixelEllipse(ctx, 12, 6, 4, 4, '#713f12');
  drawPixelEllipse(ctx, 12, 6, 3, 3, '#f3ebc2');
  // Piquito superior peludo de la cola
  ctx.fillStyle = '#713f12';
  ctx.fillRect(10, 1, 4, 3);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(11, 2, 2, 3);
  ctx.fillStyle = '#d6cba0';
  ctx.fillRect(13, 6, 2, 2);
  ctx.fillRect(9, 7, 2, 2);

  // --- POSTE DE MADERA ---
  ctx.fillStyle = '#5c330c';
  ctx.fillRect(10, 21, 4, 8);
  ctx.fillStyle = '#a16207';
  ctx.fillRect(11, 21, 2, 7);

  // --- CUERPO VERTICAL/FRONTAL AMARILLO DORADO DEL BUZÓN ---
  // Contorno redondeado arriba
  ctx.fillStyle = '#713f12';
  ctx.fillRect(7, 11, 10, 12);
  ctx.fillRect(8, 10, 8, 13);

  // Frente amarillo dorado con degradado cálido
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(8, 12, 8, 10);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(8, 11, 7, 10);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(8, 11, 6, 4);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(9, 11, 4, 2);

  // Ranura oscura horizontal para cartas
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(9, 15, 6, 2);
  // Borde inferior iluminado bajo la ranura
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(9, 17, 6, 1);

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
