export interface SpriteFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type FacingDirection =
  | 'down'
  | 'down-left'
  | 'left'
  | 'up-left'
  | 'up'
  | 'up-right'
  | 'right'
  | 'down-right';

/**
 * Coordenadas exactas (bounding boxes) medidas sobre public/eevee-sheet.png (293x308).
 * Fila 0 contiene poses estáticas limpias; Fila 6 contiene la caminata en 5 direcciones;
 * Fila 8 [0..1] contiene a Eevee acurrucado/agachado.
 */
export const EEVEE_FRAMES = {
  idleDown: { x: 32, y: 3, w: 19, h: 21 } satisfies SpriteFrame,
  idleUp: { x: 75, y: 0, w: 21, h: 24 } satisfies SpriteFrame,
  walk: {
    down: [
      { x: 0, y: 141, w: 19, h: 18 },
      { x: 20, y: 141, w: 19, h: 18 },
    ],
    'down-left': [
      { x: 41, y: 139, w: 19, h: 20 },
      { x: 61, y: 139, w: 15, h: 20 },
    ],
    left: [
      { x: 78, y: 139, w: 21, h: 20 },
      { x: 100, y: 139, w: 20, h: 20 },
    ],
    'up-left': [
      { x: 122, y: 138, w: 15, h: 21 },
      { x: 138, y: 138, w: 19, h: 21 },
    ],
    up: [
      { x: 159, y: 140, w: 19, h: 19 },
      { x: 179, y: 140, w: 19, h: 19 },
    ],
  },
  crouch: [
    { x: 0, y: 195, w: 20, h: 14 },
    { x: 21, y: 195, w: 20, h: 14 },
  ] satisfies SpriteFrame[],
} as const;

/** Determina la dirección de 8 vías a partir de un vector de movimiento. */
export function vectorToDirection(dx: number, dy: number): FacingDirection {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);

  if (ax > 0.25 && ay > 0.25) {
    if (dx < 0 && dy > 0) return 'down-left';
    if (dx > 0 && dy > 0) return 'down-right';
    if (dx < 0 && dy < 0) return 'up-left';
    return 'up-right';
  }

  if (ay >= ax) {
    return dy >= 0 ? 'down' : 'up';
  }
  return dx < 0 ? 'left' : 'right';
}

/** Obtiene el frame actual de Eevee y si debe voltearse horizontalmente. */
export function resolveEeveeSprite(params: {
  direction: FacingDirection;
  isMoving: boolean;
  isCrouching: boolean;
  animTime: number;
  lastHorizontal: 'left' | 'right';
}): { frame: SpriteFrame; flipX: boolean } {
  const { direction, isMoving, isCrouching, animTime, lastHorizontal } = params;

  if (isCrouching) {
    const idx = Math.floor(animTime * 2) % EEVEE_FRAMES.crouch.length;
    return {
      frame: EEVEE_FRAMES.crouch[idx],
      flipX: lastHorizontal === 'right',
    };
  }

  const walkIndex = isMoving ? Math.floor(animTime * 7) % 2 : 0;

  switch (direction) {
    case 'down':
      return {
        frame: isMoving ? EEVEE_FRAMES.walk.down[walkIndex] : EEVEE_FRAMES.idleDown,
        flipX: false,
      };
    case 'up':
      return {
        frame: isMoving ? EEVEE_FRAMES.walk.up[walkIndex] : EEVEE_FRAMES.idleUp,
        flipX: false,
      };
    case 'left':
      return {
        frame: EEVEE_FRAMES.walk.left[walkIndex],
        flipX: false,
      };
    case 'right':
      return {
        frame: EEVEE_FRAMES.walk.left[walkIndex],
        flipX: true,
      };
    case 'down-left':
      return {
        frame: EEVEE_FRAMES.walk['down-left'][walkIndex],
        flipX: false,
      };
    case 'down-right':
      return {
        frame: EEVEE_FRAMES.walk['down-left'][walkIndex],
        flipX: true,
      };
    case 'up-left':
      return {
        frame: EEVEE_FRAMES.walk['up-left'][walkIndex],
        flipX: false,
      };
    case 'up-right':
      return {
        frame: EEVEE_FRAMES.walk['up-left'][walkIndex],
        flipX: true,
      };
  }
}
