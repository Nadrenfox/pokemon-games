import type { FacingDirection, SpriteFrame } from './eeveeSprites';

/**
 * Coordenadas exactas (bounding boxes) medidas sobre public/mudkip-sheet.png (189x313).
 * Fila 0: [0..2] up, [3..5] down
 * Fila 1: [0..2] up-left, [3..5] up-right
 * Fila 2: [0..2] left, [3..5] right
 * Fila 3: [0..2] down-left, [3..5] down-right
 */
export const MUDKIP_FRAMES = {
  idle: {
    up: [
      { x: 24, y: 3, w: 17, h: 21 },
      { x: 6, y: 7, w: 17, h: 17 },
    ],
    down: [
      { x: 79, y: 6, w: 17, h: 18 },
      { x: 97, y: 6, w: 17, h: 18 },
    ],
    left: [
      { x: 19, y: 49, w: 19, h: 18 },
      { x: 0, y: 48, w: 18, h: 19 },
    ],
    right: [
      { x: 82, y: 49, w: 19, h: 18 },
      { x: 102, y: 48, w: 18, h: 19 },
    ],
    'up-left': [
      { x: 26, y: 26, w: 16, h: 20 },
      { x: 9, y: 27, w: 16, h: 19 },
    ],
    'up-right': [
      { x: 78, y: 26, w: 16, h: 20 },
      { x: 95, y: 27, w: 16, h: 19 },
    ],
    'down-left': [
      { x: 21, y: 68, w: 18, h: 18 },
      { x: 4, y: 68, w: 16, h: 18 },
    ],
    'down-right': [
      { x: 81, y: 68, w: 18, h: 18 },
      { x: 100, y: 68, w: 16, h: 18 },
    ],
  },
  walk: {
    up: [
      { x: 6, y: 7, w: 17, h: 17 },
      { x: 24, y: 3, w: 17, h: 21 },
      { x: 42, y: 0, w: 17, h: 24 },
    ],
    down: [
      { x: 61, y: 5, w: 17, h: 19 },
      { x: 79, y: 6, w: 17, h: 18 },
      { x: 97, y: 6, w: 17, h: 18 },
    ],
    'up-left': [
      { x: 9, y: 27, w: 16, h: 19 },
      { x: 26, y: 26, w: 16, h: 20 },
      { x: 43, y: 25, w: 16, h: 21 },
    ],
    'up-right': [
      { x: 61, y: 25, w: 16, h: 21 },
      { x: 78, y: 26, w: 16, h: 20 },
      { x: 95, y: 27, w: 16, h: 19 },
    ],
    left: [
      { x: 0, y: 48, w: 18, h: 19 },
      { x: 19, y: 49, w: 19, h: 18 },
      { x: 39, y: 47, w: 20, h: 20 },
    ],
    right: [
      { x: 61, y: 47, w: 20, h: 20 },
      { x: 82, y: 49, w: 19, h: 18 },
      { x: 102, y: 48, w: 18, h: 19 },
    ],
    'down-left': [
      { x: 4, y: 68, w: 16, h: 18 },
      { x: 21, y: 68, w: 18, h: 18 },
      { x: 40, y: 68, w: 19, h: 18 },
    ],
    'down-right': [
      { x: 61, y: 68, w: 19, h: 18 },
      { x: 81, y: 68, w: 18, h: 18 },
      { x: 100, y: 68, w: 16, h: 18 },
    ],
  },
} as const satisfies {
  idle: Record<FacingDirection, readonly SpriteFrame[]>;
  walk: Record<FacingDirection, readonly SpriteFrame[]>;
};

const PING_PONG_3 = [0, 1, 2, 1] as const;

/** Selecciona el frame actual de Mudkip según su dirección y estado. */
export function resolveMudkipSprite(params: {
  direction: FacingDirection;
  isMoving: boolean;
  animTime: number;
}): { frame: SpriteFrame; flipX: boolean } {
  const { direction, isMoving, animTime } = params;
  const frames = isMoving ? MUDKIP_FRAMES.walk[direction] : MUDKIP_FRAMES.idle[direction];

  if (isMoving) {
    const step = PING_PONG_3[Math.floor(animTime * 6.5) % PING_PONG_3.length];
    return { frame: frames[step % frames.length], flipX: false };
  }

  const idleIdx = Math.floor(animTime * 2) % frames.length;
  return { frame: frames[idleIdx], flipX: false };
}
