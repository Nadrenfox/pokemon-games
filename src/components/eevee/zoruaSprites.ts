import type { FacingDirection, SpriteFrame } from './eeveeSprites';

/**
 * Coordenadas exactas (bounding boxes) medidas sobre public/zorua-sheet.png (320x265).
 * Columna Idle (izquierda): 8 direcciones completas en vertical x 2 frames cada una.
 * Columna Movement/Attack (derecha): 8 direcciones completas en vertical x 3 frames cada una.
 */
export const ZORUA_FRAMES = {
  idle: {
    down: [
      { x: 76, y: 24, w: 19, h: 21 },
      { x: 99, y: 24, w: 19, h: 21 },
    ],
    up: [
      { x: 74, y: 49, w: 19, h: 24 },
      { x: 100, y: 49, w: 19, h: 24 },
    ],
    left: [
      { x: 76, y: 78, w: 20, h: 21 },
      { x: 101, y: 79, w: 20, h: 21 },
    ],
    right: [
      { x: 74, y: 104, w: 20, h: 21 },
      { x: 100, y: 104, w: 20, h: 21 },
    ],
    'down-left': [
      { x: 76, y: 130, w: 19, h: 22 },
      { x: 104, y: 130, w: 15, h: 22 },
    ],
    'down-right': [
      { x: 73, y: 156, w: 19, h: 22 },
      { x: 103, y: 157, w: 15, h: 22 },
    ],
    'up-left': [
      { x: 77, y: 185, w: 15, h: 21 },
      { x: 100, y: 183, w: 19, h: 21 },
    ],
    'up-right': [
      { x: 77, y: 211, w: 15, h: 21 },
      { x: 101, y: 212, w: 19, h: 21 },
    ],
  },
  walk: {
    down: [
      { x: 140, y: 39, w: 19, h: 24 },
      { x: 170, y: 38, w: 21, h: 21 },
      { x: 201, y: 40, w: 21, h: 23 },
    ],
    up: [
      { x: 139, y: 68, w: 19, h: 24 },
      { x: 169, y: 64, w: 21, h: 30 },
      { x: 202, y: 69, w: 19, h: 21 },
    ],
    left: [
      { x: 136, y: 98, w: 22, h: 23 },
      { x: 166, y: 96, w: 25, h: 24 },
      { x: 200, y: 100, w: 23, h: 21 },
    ],
    right: [
      { x: 137, y: 125, w: 22, h: 23 },
      { x: 168, y: 122, w: 25, h: 24 },
      { x: 200, y: 128, w: 23, h: 21 },
    ],
    'down-left': [
      { x: 139, y: 154, w: 17, h: 23 },
      { x: 169, y: 152, w: 20, h: 22 },
      { x: 200, y: 155, w: 22, h: 21 },
    ],
    'down-right': [
      { x: 138, y: 182, w: 17, h: 23 },
      { x: 169, y: 181, w: 20, h: 22 },
      { x: 202, y: 181, w: 22, h: 21 },
    ],
    'up-left': [
      { x: 139, y: 210, w: 18, h: 23 },
      { x: 168, y: 206, w: 20, h: 25 },
      { x: 199, y: 208, w: 27, h: 20 },
    ],
    'up-right': [
      { x: 140, y: 237, w: 18, h: 23 },
      { x: 171, y: 234, w: 20, h: 25 },
      { x: 198, y: 235, w: 27, h: 20 },
    ],
  },
} as const satisfies {
  idle: Record<FacingDirection, readonly SpriteFrame[]>;
  walk: Record<FacingDirection, readonly SpriteFrame[]>;
};

const PING_PONG_3 = [0, 1, 2, 1] as const;

/** Selecciona el frame actual de Zorua según su dirección y estado (sin volteo artificial). */
export function resolveZoruaSprite(params: {
  direction: FacingDirection;
  isMoving: boolean;
  animTime: number;
}): { frame: SpriteFrame; flipX: boolean } {
  const { direction, isMoving, animTime } = params;
  const frames = isMoving ? ZORUA_FRAMES.walk[direction] : ZORUA_FRAMES.idle[direction];

  if (isMoving) {
    const step = PING_PONG_3[Math.floor(animTime * 7.5) % PING_PONG_3.length];
    return { frame: frames[step % frames.length], flipX: false };
  }

  const idleIdx = Math.floor(animTime * 2.2) % frames.length;
  return { frame: frames[idleIdx], flipX: false };
}
