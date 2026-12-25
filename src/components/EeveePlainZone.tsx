import { useEffect, useRef, useState } from 'react';
import {
  resolveEeveeSprite,
  vectorToDirection,
  type FacingDirection,
  type SpriteFrame,
} from './eevee/eeveeSprites';
import eeveelutionMetaRaw from './eevee/eeveelutionMeta.json';
import {
  createPlainGroundCanvas,
  createPlainPropSprites,
  ESPEON_POS,
  isWalkableInPlain,
  moveInPlain,
  PLAIN_POND,
  PLAIN_PROPS,
  PLAIN_SOUTH_EXIT,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type PlainProp,
} from './eevee/plainAssets';

interface EeveePlainZoneProps {
  onReturnToForest: () => void;
}

type EeveelutionKey =
  | 'vaporeon'
  | 'jolteon'
  | 'flareon'
  | 'espeon'
  | 'umbreon'
  | 'leafeon'
  | 'glaceon'
  | 'sylveon';

interface AnimMeta {
  frameW: number;
  frameH: number;
  frames: number;
}

interface EeveelutionMetaEntry {
  dexId: number;
  name: string;
  idle: AnimMeta;
  walk: AnimMeta;
}

type EeveelutionMetaMap = Partial<Record<EeveelutionKey, EeveelutionMetaEntry>>;

const EEVEELUTION_META = eeveelutionMetaRaw as EeveelutionMetaMap;

interface EeveelutionDef {
  key: EeveelutionKey;
  dexId: number;
  name: string;
  startX: number;
  startY: number;
  isLeader?: boolean;
  roamBounds?: { minX: number; maxX: number; minY: number; maxY: number };
}

/** Las 8 Eeveelutions repartidas por la Llanura de Eevee (Espeon inmóvil al centro, Vaporeon junto al lago). */
const EEVEELUTION_DEFS: EeveelutionDef[] = [
  {
    key: 'espeon',
    dexId: 196,
    name: 'Espeon',
    startX: ESPEON_POS.x,
    startY: ESPEON_POS.y,
    isLeader: true,
  },
  {
    key: 'vaporeon',
    dexId: 134,
    name: 'Vaporeon',
    startX: 248,
    startY: 138,
    roamBounds: { minX: 224, maxX: 340, minY: 86, maxY: 196 },
  },
  {
    key: 'jolteon',
    dexId: 135,
    name: 'Jolteon',
    startX: 62,
    startY: 76,
    roamBounds: { minX: 24, maxX: 118, minY: 32, maxY: 110 },
  },
  {
    key: 'flareon',
    dexId: 136,
    name: 'Flareon',
    startX: 282,
    startY: 70,
    roamBounds: { minX: 226, maxX: 338, minY: 30, maxY: 96 },
  },
  {
    key: 'umbreon',
    dexId: 197,
    name: 'Umbreon',
    startX: 64,
    startY: 146,
    roamBounds: { minX: 24, maxX: 134, minY: 116, maxY: 184 },
  },
  {
    key: 'leafeon',
    dexId: 470,
    name: 'Leafeon',
    startX: 108,
    startY: 188,
    roamBounds: { minX: 40, maxX: 156, minY: 148, maxY: 204 },
  },
  {
    key: 'glaceon',
    dexId: 471,
    name: 'Glaceon',
    startX: 126,
    startY: 54,
    roamBounds: { minX: 74, maxX: 158, minY: 28, maxY: 82 },
  },
  {
    key: 'sylveon',
    dexId: 700,
    name: 'Sylveon',
    startX: 232,
    startY: 184,
    roamBounds: { minX: 196, maxX: 306, minY: 152, maxY: 204 },
  },
];

/** Orden estándar de filas en PMDCollab (8 direcciones, 0..7). */
const PMD_DIR_ROW: Record<FacingDirection, number> = {
  down: 0,
  'down-right': 1,
  right: 2,
  'up-right': 3,
  up: 4,
  'up-left': 5,
  left: 6,
  'down-left': 7,
};

interface EeveelutionActor {
  key: EeveelutionKey;
  dexId: number;
  name: string;
  isLeader: boolean;
  x: number;
  y: number;
  direction: FacingDirection;
  isMoving: boolean;
  target: { x: number; y: number } | null;
  pauseTimer: number;
  walkTimer: number;
  talkHoldTimer: number;
  speed: number;
  roamBounds?: { minX: number; maxX: number; minY: number; maxY: number };
}

interface EeveelutionSpriteBundle {
  idleImg: HTMLImageElement;
  idleReady: boolean;
  idleBottomPad: number;
  walkImg: HTMLImageElement;
  walkReady: boolean;
  walkBottomPad: number;
  fallbackImg: HTMLImageElement | null;
  fallbackReady: boolean;
}

/** Mide cuántos píxeles transparentes hay debajo de los pies del primer frame PMD. */
function measureFrameBottomPad(img: HTMLImageElement, frameW: number, frameH: number): number {
  try {
    const c = document.createElement('canvas');
    c.width = frameW;
    c.height = frameH;
    const g = c.getContext('2d');
    if (!g) return 10;
    g.drawImage(img, 0, 0, frameW, frameH, 0, 0, frameW, frameH);
    const data = g.getImageData(0, 0, frameW, frameH).data;
    for (let y = frameH - 1; y >= 0; y--) {
      for (let x = 0; x < frameW; x++) {
        if (data[(y * frameW + x) * 4 + 3] > 20) {
          return Math.max(0, frameH - 1 - y);
        }
      }
    }
  } catch {
    // Fallback si el navegador bloquea getImageData
  }
  return 10;
}

interface DialogState {
  key: EeveelutionKey;
  name: string;
  text: string;
  leftPct: number;
  topPct: number;
  below: boolean;
}

const EEVEE_SPEED = 72;
const INTERACT_RADIUS = 44;
const WORLD_RENDER_SCALE = 3; // 360x220 -> 1080x660
const CHARACTER_PIXEL_SCALE = 4;
const ESPEON_MESSAGE =
  '¡Bienvenido a la Llanura de Eevee! Pronto abriré un minijuego especial aquí.';

function computeOverlayPos(wx: number, wy: number, belowThreshold = 74) {
  const leftPct = Math.max(20, Math.min(80, (wx / WORLD_WIDTH) * 100));
  const below = wy < belowThreshold;
  const topPct = below ? ((wy + 8) / WORLD_HEIGHT) * 100 : ((wy - 32) / WORLD_HEIGHT) * 100;
  return { leftPct, topPct, below };
}

function randomIdlePause(): number {
  return 1.6 + Math.random() * 2.6;
}

/** Elige un destino caminable dentro del área de una Eeveelution evitando obstáculos. */
function pickEeveelutionTarget(actor: EeveelutionActor): { x: number; y: number } | null {
  const bounds = actor.roamBounds ?? {
    minX: 24,
    maxX: WORLD_WIDTH - 24,
    minY: 28,
    maxY: WORLD_HEIGHT - 20,
  };

  for (let i = 0; i < 16; i++) {
    const tx = bounds.minX + Math.random() * (bounds.maxX - bounds.minX);
    const ty = bounds.minY + Math.random() * (bounds.maxY - bounds.minY);
    if (Math.hypot(tx - actor.x, ty - actor.y) < 18) continue;
    if (!isWalkableInPlain(tx, ty, true)) continue;

    // Verificar que el tramo intermedio no choque de frente
    let clear = true;
    for (const t of [0.33, 0.66]) {
      const mx = actor.x + (tx - actor.x) * t;
      const my = actor.y + (ty - actor.y) * t;
      if (!isWalkableInPlain(mx, my, true)) {
        clear = false;
        break;
      }
    }
    if (clear) {
      return { x: tx, y: ty };
    }
  }
  return null;
}

/** Dibuja la sombra y a Eevee con escalado entero nítido. */
function drawEeveeSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  frame: SpriteFrame,
  x: number,
  y: number,
  flipX: boolean
) {
  const px = Math.round(x * WORLD_RENDER_SCALE);
  const py = Math.round(y * WORLD_RENDER_SCALE);
  const drawW = frame.w * CHARACTER_PIXEL_SCALE;
  const drawH = frame.h * CHARACTER_PIXEL_SCALE;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = 'rgba(18, 42, 18, 0.35)';
  ctx.fillRect(
    px - 6 * WORLD_RENDER_SCALE,
    py - 2 * WORLD_RENDER_SCALE,
    12 * WORLD_RENDER_SCALE,
    3 * WORLD_RENDER_SCALE
  );
  ctx.fillRect(
    px - 5 * WORLD_RENDER_SCALE,
    py - 3 * WORLD_RENDER_SCALE,
    10 * WORLD_RENDER_SCALE,
    WORLD_RENDER_SCALE
  );

  if (flipX) {
    ctx.translate(px, py);
    ctx.scale(-1, 1);
    ctx.drawImage(
      img,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      Math.round(-drawW / 2),
      -drawH,
      drawW,
      drawH
    );
  } else {
    ctx.drawImage(
      img,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      Math.round(px - drawW / 2),
      py - drawH,
      drawW,
      drawH
    );
  }
  ctx.restore();
}

/**
 * Dibuja una Eeveelution usando su spritesheet PMDCollab (8 filas por dirección)
 * o, si aún no se han descargado los PNGs locales, usa el sprite oficial de PokéAPI.
 */
function drawEeveelutionSprite(
  ctx: CanvasRenderingContext2D,
  actor: EeveelutionActor,
  bundle: EeveelutionSpriteBundle,
  animTime: number
) {
  const px = Math.round(actor.x * WORLD_RENDER_SCALE);
  const py = Math.round(actor.y * WORLD_RENDER_SCALE);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;

  // Sombra suave bajo el Pokémon
  ctx.fillStyle = 'rgba(18, 42, 18, 0.34)';
  ctx.fillRect(
    px - 7 * WORLD_RENDER_SCALE,
    py - 2 * WORLD_RENDER_SCALE,
    14 * WORLD_RENDER_SCALE,
    3 * WORLD_RENDER_SCALE
  );
  ctx.fillRect(
    px - 5 * WORLD_RENDER_SCALE,
    py - 3 * WORLD_RENDER_SCALE,
    10 * WORLD_RENDER_SCALE,
    WORLD_RENDER_SCALE
  );

  const meta = EEVEELUTION_META[actor.key];
  const useWalk = actor.isMoving && bundle.walkReady;
  const pmdImg = useWalk ? bundle.walkImg : bundle.idleReady ? bundle.idleImg : bundle.walkReady ? bundle.walkImg : null;
  const animMeta = useWalk ? meta?.walk : meta?.idle;

  if (pmdImg && pmdImg.naturalWidth > 0 && pmdImg.naturalHeight > 0) {
    const row = PMD_DIR_ROW[actor.direction] ?? 0;
    const frameH = animMeta?.frameH || Math.max(1, Math.floor(pmdImg.naturalHeight / 8));
    const frameW = animMeta?.frameW || frameH;
    const colsFromSheet = Math.max(1, Math.floor(pmdImg.naturalWidth / frameW));
    const totalFrames = Math.min(colsFromSheet, Math.max(1, animMeta?.frames || colsFromSheet));

    const fps = actor.isMoving ? 7 : 3;
    const frameIdx = Math.floor(animTime * fps + actor.dexId * 0.13) % totalFrames;
    const sx = frameIdx * frameW;
    const sy = Math.min(row * frameH, Math.max(0, pmdImg.naturalHeight - frameH));

    // Escala 3x exacta (1 px de sprite PMD = 1 px lógico del mundo) apoyando los pies sobre la sombra
    const drawW = frameW * WORLD_RENDER_SCALE;
    const drawH = frameH * WORLD_RENDER_SCALE;
    const bottomPad = useWalk ? bundle.walkBottomPad : bundle.idleBottomPad;

    ctx.drawImage(
      pmdImg,
      sx,
      sy,
      frameW,
      frameH,
      Math.round(px - drawW / 2),
      Math.round(py - drawH + bottomPad * WORLD_RENDER_SCALE),
      drawW,
      drawH
    );
    ctx.restore();
    return;
  }

  // Fallback automático: sprite oficial de PokéAPI
  if (bundle.fallbackImg && bundle.fallbackReady && bundle.fallbackImg.naturalWidth > 0) {
    const drawSize = 36 * WORLD_RENDER_SCALE;
    const bob = actor.isMoving
      ? Math.round(Math.abs(Math.sin(animTime * 9)) * 2) * WORLD_RENDER_SCALE
      : 0;
    const flipX =
      actor.direction === 'right' ||
      actor.direction === 'up-right' ||
      actor.direction === 'down-right';

    if (flipX) {
      ctx.translate(px, py - bob);
      ctx.scale(-1, 1);
      ctx.drawImage(
        bundle.fallbackImg,
        Math.round(-drawSize / 2),
        Math.round(-drawSize + 8 * WORLD_RENDER_SCALE),
        drawSize,
        drawSize
      );
    } else {
      ctx.drawImage(
        bundle.fallbackImg,
        Math.round(px - drawSize / 2),
        Math.round(py - bob - drawSize + 8 * WORLD_RENDER_SCALE),
        drawSize,
        drawSize
      );
    }
  }

  ctx.restore();
}

export function EeveePlainZone({ onReturnToForest }: EeveePlainZoneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const virtualDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const crouchToggleRef = useRef<boolean>(false);
  const exitedRef = useRef<boolean>(false);

  // Eevee entra desde el sur por el caminito de piedra mirando hacia arriba
  const eeveePosRef = useRef({ x: 180, y: WORLD_HEIGHT - 24 });

  const actorsRef = useRef<EeveelutionActor[]>(
    EEVEELUTION_DEFS.map((def, idx) => ({
      key: def.key,
      dexId: def.dexId,
      name: def.name,
      isLeader: Boolean(def.isLeader),
      x: def.startX,
      y: def.startY,
      direction: 'down',
      isMoving: false,
      target: null,
      pauseTimer: 1.0 + idx * 0.45,
      walkTimer: 0,
      talkHoldTimer: 0,
      speed: 24 + (idx % 3) * 4,
      roamBounds: def.roamBounds,
    }))
  );

  const activeDialogKeyRef = useRef<EeveelutionKey | null>(null);

  const [isCrouchingUi, setIsCrouchingUi] = useState(false);
  const [nearActorName, setNearActorName] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  function closeDialog() {
    const prevKey = activeDialogKeyRef.current;
    if (prevKey) {
      const actor = actorsRef.current.find((a) => a.key === prevKey);
      if (actor && !actor.isLeader) {
        actor.talkHoldTimer = 0;
        actor.pauseTimer = 0.8 + Math.random() * 1.4;
      }
    }
    activeDialogKeyRef.current = null;
    setDialog(null);
  }

  function interactWithActor(actor: EeveelutionActor) {
    // Liberar al actor anterior si había otro diálogo abierto
    if (activeDialogKeyRef.current && activeDialogKeyRef.current !== actor.key) {
      const prev = actorsRef.current.find((a) => a.key === activeDialogKeyRef.current);
      if (prev && !prev.isLeader) {
        prev.talkHoldTimer = 0;
      }
    }

    const dx = eeveePosRef.current.x - actor.x;
    const dy = eeveePosRef.current.y - actor.y;
    if (Math.hypot(dx, dy) > 0.5) {
      actor.direction = vectorToDirection(dx, dy);
    }

    actor.isMoving = false;
    actor.target = null;
    if (!actor.isLeader) {
      actor.talkHoldTimer = 5.0;
    }

    const text = actor.isLeader
      ? ESPEON_MESSAGE
      : `¡${actor.name}! Próximamente tendré algo que decir.`;

    activeDialogKeyRef.current = actor.key;
    setDialog({
      key: actor.key,
      name: actor.name,
      text,
      ...computeOverlayPos(actor.x, actor.y, 74),
    });
  }

  function findClosestInteractable(x: number, y: number): EeveelutionActor | null {
    let best: EeveelutionActor | null = null;
    let bestDist = INTERACT_RADIUS;
    for (const actor of actorsRef.current) {
      const d = Math.hypot(x - actor.x, y - actor.y);
      if (d <= bestDist) {
        bestDist = d;
        best = actor;
      }
    }
    return best;
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    exitedRef.current = false;

    const groundCanvas = createPlainGroundCanvas();
    const propSprites = createPlainPropSprites();

    const eeveeImg = new Image();
    eeveeImg.src = '/eevee-sheet.png';
    let eeveeReady = false;
    eeveeImg.onload = () => {
      eeveeReady = true;
    };

    // Cargar sprites PMDCollab locales con fallback automático a PokéAPI
    const spriteBundles = new Map<EeveelutionKey, EeveelutionSpriteBundle>();

    function triggerFallback(bundle: EeveelutionSpriteBundle, dexId: number) {
      if (bundle.fallbackImg) return;
      const fb = new Image();
      fb.crossOrigin = 'anonymous';
      fb.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dexId}.png`;
      fb.onload = () => {
        bundle.fallbackReady = true;
      };
      bundle.fallbackImg = fb;
    }

    for (const def of EEVEELUTION_DEFS) {
      const meta = EEVEELUTION_META[def.key];
      const bundle: EeveelutionSpriteBundle = {
        idleImg: new Image(),
        idleReady: false,
        idleBottomPad: 10,
        walkImg: new Image(),
        walkReady: false,
        walkBottomPad: 10,
        fallbackImg: null,
        fallbackReady: false,
      };

      bundle.idleImg.onload = () => {
        const frameH = meta?.idle?.frameH || Math.max(1, Math.floor(bundle.idleImg.naturalHeight / 8));
        const frameW = meta?.idle?.frameW || frameH;
        bundle.idleBottomPad = measureFrameBottomPad(bundle.idleImg, frameW, frameH);
        bundle.idleReady = true;
      };
      bundle.idleImg.onerror = () => {
        triggerFallback(bundle, def.dexId);
      };
      bundle.idleImg.src = `/eeveelutions/${def.key}-idle.png`;

      bundle.walkImg.onload = () => {
        const frameH = meta?.walk?.frameH || Math.max(1, Math.floor(bundle.walkImg.naturalHeight / 8));
        const frameW = meta?.walk?.frameW || frameH;
        bundle.walkBottomPad = measureFrameBottomPad(bundle.walkImg, frameW, frameH);
        bundle.walkReady = true;
      };
      bundle.walkImg.onerror = () => {
        triggerFallback(bundle, def.dexId);
      };
      bundle.walkImg.src = `/eeveelutions/${def.key}-walk.png`;

      spriteBundles.set(def.key, bundle);
    }

    const state = {
      x: eeveePosRef.current.x,
      y: eeveePosRef.current.y,
      direction: 'up' as FacingDirection,
      lastHorizontal: 'left' as 'left' | 'right',
      isMoving: false,
      animTime: 0,
      lastNearName: null as string | null,
    };

    function getInputDir() {
      const keys = keysRef.current;
      let dx = 0;
      let dy = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;

      if (dx === 0 && dy === 0) {
        dx = virtualDirRef.current.dx;
        dy = virtualDirRef.current.dy;
      }
      return { dx, dy };
    }

    function onKeyDown(e: KeyboardEvent) {
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      if (e.code === 'Escape' && !e.repeat) {
        if (activeDialogKeyRef.current) {
          e.preventDefault();
          closeDialog();
        }
        return;
      }

      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
        const nearest = findClosestInteractable(state.x, state.y);
        if (nearest) {
          e.preventDefault();
          interactWithActor(nearest);
        }
        return;
      }

      if (e.code === 'Space' && !e.repeat) {
        crouchToggleRef.current = !crouchToggleRef.current;
        if (crouchToggleRef.current) targetRef.current = null;
        setIsCrouchingUi(crouchToggleRef.current);
        return;
      }

      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        if (activeDialogKeyRef.current) {
          closeDialog();
        }
        keysRef.current.add(e.code);
        targetRef.current = null;
        if (crouchToggleRef.current) {
          crouchToggleRef.current = false;
          setIsCrouchingUi(false);
        }
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      keysRef.current.delete(e.code);
    }

    function onWindowBlur() {
      keysRef.current.clear();
      virtualDirRef.current = { dx: 0, dy: 0 };
    }

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    let rafId = 0;
    let prevTime = performance.now();

    function frame(now: number) {
      const dt = Math.min(0.05, Math.max(0, (now - prevTime) / 1000));
      prevTime = now;
      state.animTime += dt;

      // 1. Movimiento de Eevee
      let { dx, dy } = getInputDir();
      if (dx === 0 && dy === 0 && targetRef.current) {
        const tx = targetRef.current.x - state.x;
        const ty = targetRef.current.y - state.y;
        const dist = Math.hypot(tx, ty);
        if (dist <= 2.5) {
          targetRef.current = null;
        } else {
          dx = tx / dist;
          dy = ty / dist;
        }
      }

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        const nx = dx / len;
        const ny = dy / len;

        const nextPos = moveInPlain(
          state.x,
          state.y,
          state.x + nx * EEVEE_SPEED * dt,
          state.y + ny * EEVEE_SPEED * dt,
          true
        );

        const movedDist = Math.hypot(nextPos.x - state.x, nextPos.y - state.y);
        if (targetRef.current && movedDist < 0.08) {
          targetRef.current = null;
        }

        state.x = nextPos.x;
        state.y = nextPos.y;
        state.isMoving = movedDist > 0.02;
        state.direction = vectorToDirection(nx, ny);
        if (nx < -0.15) state.lastHorizontal = 'left';
        else if (nx > 0.15) state.lastHorizontal = 'right';

        // Transición automática de vuelta al Claro de Eevee al bajar por el caminito de piedra sur
        if (
          !exitedRef.current &&
          state.y >= PLAIN_SOUTH_EXIT.triggerY &&
          state.x >= PLAIN_SOUTH_EXIT.minX &&
          state.x <= PLAIN_SOUTH_EXIT.maxX &&
          ny > 0.2
        ) {
          exitedRef.current = true;
          keysRef.current.clear();
          virtualDirRef.current = { dx: 0, dy: 0 };
          targetRef.current = null;
          onReturnToForest();
          return;
        }
      } else {
        state.isMoving = false;
      }

      eeveePosRef.current.x = state.x;
      eeveePosRef.current.y = state.y;

      // 2. Comportamiento de las 8 Eeveelutions
      for (const actor of actorsRef.current) {
        if (actor.isLeader) {
          // Espeon permanece inmóvil frente a la Casa de Eevee
          actor.isMoving = false;
          if (activeDialogKeyRef.current !== actor.key) {
            actor.direction = 'down';
          }
          continue;
        }

        // Si está mostrando diálogo o recién saludado, permanece quieto mirando a Eevee
        if (activeDialogKeyRef.current === actor.key || actor.talkHoldTimer > 0) {
          actor.isMoving = false;
          if (activeDialogKeyRef.current !== actor.key) {
            actor.talkHoldTimer = Math.max(0, actor.talkHoldTimer - dt);
          }
          continue;
        }

        if (actor.target) {
          const ax = actor.target.x - actor.x;
          const ay = actor.target.y - actor.y;
          const dist = Math.hypot(ax, ay);
          actor.walkTimer -= dt;

          if (dist <= 2 || actor.walkTimer <= 0) {
            actor.target = null;
            actor.isMoving = false;
            actor.pauseTimer = randomIdlePause();
          } else {
            const nx = ax / dist;
            const ny = ay / dist;
            const nextPos = moveInPlain(
              actor.x,
              actor.y,
              actor.x + nx * actor.speed * dt,
              actor.y + ny * actor.speed * dt,
              true
            );
            const movedDist = Math.hypot(nextPos.x - actor.x, nextPos.y - actor.y);
            actor.x = nextPos.x;
            actor.y = nextPos.y;
            actor.direction = vectorToDirection(nx, ny);

            if (movedDist < 0.04) {
              actor.target = null;
              actor.isMoving = false;
              actor.pauseTimer = randomIdlePause();
            } else {
              actor.isMoving = true;
            }
          }
        } else {
          actor.isMoving = false;
          actor.pauseTimer -= dt;
          if (actor.pauseTimer <= 0) {
            actor.target = pickEeveelutionTarget(actor);
            actor.walkTimer = 2.2 + Math.random() * 2.2;
            if (!actor.target) {
              actor.pauseTimer = 1.2;
            }
          }
        }
      }

      // 3. Cercanía a la Eeveelution más próxima
      const nearest = findClosestInteractable(state.x, state.y);
      const nextNearName = nearest ? nearest.name : null;
      if (nextNearName !== state.lastNearName) {
        state.lastNearName = nextNearName;
        setNearActorName(nextNearName);
      }

      // 4. Renderizado pixel art
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, WORLD_WIDTH * WORLD_RENDER_SCALE, WORLD_HEIGHT * WORLD_RENDER_SCALE);
      ctx.setTransform(WORLD_RENDER_SCALE, 0, 0, WORLD_RENDER_SCALE, 0, 0);

      // Fondo estático de la llanura
      ctx.drawImage(groundCanvas, 0, 0);

      // Ondas suaves animadas sobre el pequeño lago
      const waveShift = Math.floor(state.animTime * 2) % 2;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.fillRect(PLAIN_POND.cx - 14 + waveShift * 2, PLAIN_POND.cy - 6, 8, 1);
      ctx.fillRect(PLAIN_POND.cx + 4 - waveShift * 2, PLAIN_POND.cy + 2, 7, 1);
      ctx.fillRect(PLAIN_POND.cx - 8 + waveShift, PLAIN_POND.cy + 8, 6, 1);

      // Señal sutil en el borde sur del caminito ("▼ Bosque")
      const southBounce = Math.floor(state.animTime * 2.5) % 2;
      ctx.fillStyle = 'rgba(17, 24, 39, 0.55)';
      ctx.fillRect(156, WORLD_HEIGHT - 14, 48, 11);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▼ Bosque', 180, WORLD_HEIGHT - 6 + southBounce);

      // Marcador sutil del punto clicado
      if (targetRef.current) {
        const pulse = Math.floor(state.animTime * 4) % 2;
        const tx = Math.round(targetRef.current.x);
        const ty = Math.round(targetRef.current.y);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(tx - 2 - pulse, ty, 1, 1);
        ctx.fillRect(tx + 2 + pulse, ty, 1, 1);
        ctx.fillRect(tx, ty - 2 - pulse, 1, 1);
        ctx.fillRect(tx, ty + 2 + pulse, 1, 1);
      }

      // 5. Y-sorting real: Eevee, las 8 Eeveelutions y los props (casa, banderín, buzón, tocón, rocas)
      type RenderEntity =
        | { type: 'eevee'; sortY: number }
        | { type: 'eeveelution'; sortY: number; actor: EeveelutionActor }
        | { type: 'prop'; sortY: number; prop: PlainProp };

      const entities: RenderEntity[] = [{ type: 'eevee', sortY: state.y }];
      for (const actor of actorsRef.current) {
        entities.push({ type: 'eeveelution', sortY: actor.y, actor });
      }
      for (const prop of PLAIN_PROPS) {
        entities.push({ type: 'prop', sortY: prop.y, prop });
      }
      entities.sort((a, b) => a.sortY - b.sortY);

      const isCrouching = crouchToggleRef.current && !state.isMoving;

      for (const entity of entities) {
        if (entity.type === 'prop') {
          const sprite = propSprites[entity.prop.kind];
          const drawX = Math.round(entity.prop.x - sprite.width / 2);
          const drawY = Math.round(entity.prop.y - sprite.height + 5);
          ctx.drawImage(sprite, drawX, drawY);
        } else if (entity.type === 'eevee') {
          if (eeveeReady) {
            const { frame, flipX } = resolveEeveeSprite({
              direction: state.direction,
              isMoving: state.isMoving,
              isCrouching,
              animTime: state.animTime,
              lastHorizontal: state.lastHorizontal,
            });
            drawEeveeSprite(ctx, eeveeImg, frame, state.x, state.y, flipX);
          }
        } else {
          const bundle = spriteBundles.get(entity.actor.key);
          if (bundle) {
            drawEeveelutionSprite(ctx, entity.actor, bundle, state.animTime);
          }

          // Indicador "!" sutil encima de la cabeza de Espeon cuando Eevee está cerca y no hay globo abierto
          if (
            entity.actor.isLeader &&
            nearest?.key === entity.actor.key &&
            !activeDialogKeyRef.current
          ) {
            const bob = Math.floor(state.animTime * 3) % 2;
            const iconX = Math.round(entity.actor.x - 4);
            const iconY = Math.round(entity.actor.y - 44 - bob);
            ctx.fillStyle = '#111111';
            ctx.fillRect(iconX - 1, iconY - 1, 10, 11);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(iconX, iconY, 8, 9);
            ctx.fillStyle = '#111111';
            ctx.fillRect(entity.actor.x - 1, iconY + 1, 2, 4);
            ctx.fillRect(entity.actor.x - 1, iconY + 6, 2, 2);
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [onReturnToForest]);

  function handleCanvasPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const wy = ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;

    // Comprobar clic directo sobre cualquiera de las 8 Eeveelutions (de abajo hacia arriba)
    const sortedByFront = [...actorsRef.current].sort((a, b) => b.y - a.y);
    for (const actor of sortedByFront) {
      const hit =
        Math.abs(wx - actor.x) <= 18 && wy >= actor.y - 32 && wy <= actor.y + 8;
      if (hit) {
        interactWithActor(actor);
        return;
      }
    }

    if (activeDialogKeyRef.current) {
      closeDialog();
    }

    crouchToggleRef.current = false;
    setIsCrouchingUi(false);
    targetRef.current = { x: wx, y: wy };
  }

  function setVirtualDir(dx: number, dy: number) {
    if (dx !== 0 || dy !== 0) {
      if (activeDialogKeyRef.current) closeDialog();
      targetRef.current = null;
      if (crouchToggleRef.current) {
        crouchToggleRef.current = false;
        setIsCrouchingUi(false);
      }
    }
    virtualDirRef.current = { dx, dy };
  }

  function handleToggleCrouch() {
    crouchToggleRef.current = !crouchToggleRef.current;
    if (crouchToggleRef.current) targetRef.current = null;
    setIsCrouchingUi(crouchToggleRef.current);
  }

  return (
    <>
      <div className="eevee-canvas-stage">
        <div className="eevee-canvas-frame plain-canvas-frame">
          <canvas
            ref={canvasRef}
            width={WORLD_WIDTH * WORLD_RENDER_SCALE}
            height={WORLD_HEIGHT * WORLD_RENDER_SCALE}
            className="eevee-forest-canvas"
            onPointerDown={handleCanvasPointerDown}
            aria-label="Llanura de Eevee: explora junto a la Casa de Eevee; pulsa E o haz clic en Espeon y las demás Eeveelutions para saludarlas"
          />

          {dialog && (
            <div
              className={`zorua-speech-bubble plain-dialog-bubble ${dialog.below ? 'is-below' : ''}`}
              style={{
                left: `${dialog.leftPct}%`,
                top: `${dialog.topPct}%`,
              }}
              role="dialog"
              aria-label={`Diálogo de ${dialog.name}`}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="plain-dialog-head">
                <span>{dialog.name}</span>
                <button
                  type="button"
                  className="zorua-menu-close"
                  onClick={closeDialog}
                  aria-label="Cerrar diálogo"
                >
                  ✕
                </button>
              </div>
              <p className="plain-dialog-text">{dialog.text}</p>
            </div>
          )}

          {nearActorName && !dialog && (
            <div className="zorua-interact-hint" aria-live="polite">
              Pulsa <kbd>E</kbd> o haz clic en {nearActorName}
            </div>
          )}
        </div>
      </div>

      <div className="eevee-forest-footer">
        <div className="eevee-controls-hint">
          <span>
            <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> o <strong>Flechas</strong> para
            recorrer la llanura
          </span>
          <span>
            <kbd>E</kbd> / <kbd>Enter</kbd> o <strong>clic en una Eeveelution</strong> para hablar
          </span>
          <span>
            Baja por el caminito de piedra para volver al <strong>Claro</strong>
          </span>
        </div>

        <div className="eevee-touch-controls" aria-label="Controles táctiles">
          <div className="eevee-dpad">
            <button
              type="button"
              className="retro-btn btn-secondary dpad-up"
              aria-label="Mover arriba"
              onPointerDown={() => setVirtualDir(0, -1)}
              onPointerUp={() => setVirtualDir(0, 0)}
              onPointerLeave={() => setVirtualDir(0, 0)}
              onPointerCancel={() => setVirtualDir(0, 0)}
            >
              ▲
            </button>
            <button
              type="button"
              className="retro-btn btn-secondary dpad-left"
              aria-label="Mover izquierda"
              onPointerDown={() => setVirtualDir(-1, 0)}
              onPointerUp={() => setVirtualDir(0, 0)}
              onPointerLeave={() => setVirtualDir(0, 0)}
              onPointerCancel={() => setVirtualDir(0, 0)}
            >
              ◀
            </button>
            <button
              type="button"
              className="retro-btn btn-secondary dpad-down"
              aria-label="Mover abajo"
              onPointerDown={() => setVirtualDir(0, 1)}
              onPointerUp={() => setVirtualDir(0, 0)}
              onPointerLeave={() => setVirtualDir(0, 0)}
              onPointerCancel={() => setVirtualDir(0, 0)}
            >
              ▼
            </button>
            <button
              type="button"
              className="retro-btn btn-secondary dpad-right"
              aria-label="Mover derecha"
              onPointerDown={() => setVirtualDir(1, 0)}
              onPointerUp={() => setVirtualDir(0, 0)}
              onPointerLeave={() => setVirtualDir(0, 0)}
              onPointerCancel={() => setVirtualDir(0, 0)}
            >
              ▶
            </button>
          </div>

          <button
            type="button"
            className={`retro-btn ${isCrouchingUi ? 'btn-primary' : 'btn-secondary'}`}
            onClick={handleToggleCrouch}
          >
            {isCrouchingUi ? 'Levantarse' : 'Agacharse'}
          </button>
        </div>
      </div>
    </>
  );
}
