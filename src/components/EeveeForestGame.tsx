import { useEffect, useRef, useState } from 'react';
import {
  resolveEeveeSprite,
  vectorToDirection,
  type FacingDirection,
  type SpriteFrame,
} from './eevee/eeveeSprites';
import { resolveZoruaSprite } from './eevee/zoruaSprites';
import {
  clampAndCollide,
  createGroundCanvas,
  createPropSprites,
  findHidingCover,
  FOREST_POND,
  FOREST_PROPS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type ForestProp,
} from './eevee/forestAssets';

interface EeveeForestGameProps {
  onBack: () => void;
}

type HideStatus =
  | { hidden: true; label: string; detail: string }
  | { hidden: false; label: string; detail: string };

interface ZoruaDialogPos {
  leftPct: number;
  topPct: number;
  below: boolean;
}

const EEVEE_SPEED = 72; // píxeles lógicos por segundo
const ZORUA_SPEED = 36; // caminata tranquila por el claro
const ZORUA_INTERACT_RADIUS = 48; // distancia lógica para hablar con E / Enter
const ZORUA_TALK_DURATION = 3.5; // segundos que dura el globo "The game"
const WORLD_RENDER_SCALE = 3; // 360x220 -> 1080x660 (píxeles enteros nítidos)
const CHARACTER_PIXEL_SCALE = 4; // drawScale = 4/3 respecto al mundo, 4x4 px exactos por píxel de sprite

const FIREFLIES = [
  { baseX: 74, baseY: 72, phase: 0.4, speed: 1.1 },
  { baseX: 162, baseY: 102, phase: 1.7, speed: 0.9 },
  { baseX: 244, baseY: 94, phase: 2.8, speed: 1.3 },
  { baseX: 128, baseY: 158, phase: 4.1, speed: 1.0 },
  { baseX: 266, baseY: 150, phase: 5.2, speed: 1.2 },
];

/** Elige un punto caminable aleatorio cerca de la posición actual de Zorua. */
function pickZoruaTarget(curX: number, curY: number): { x: number; y: number } {
  for (let i = 0; i < 14; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 36 + Math.random() * 68;
    const rx = Math.max(26, Math.min(WORLD_WIDTH - 26, curX + Math.cos(angle) * radius));
    const ry = Math.max(38, Math.min(WORLD_HEIGHT - 18, curY + Math.sin(angle) * radius));
    const clamped = clampAndCollide(rx, ry);
    const shifted = Math.hypot(clamped.x - rx, clamped.y - ry);
    const travelDist = Math.hypot(clamped.x - curX, clamped.y - curY);
    if (shifted < 1.5 && travelDist >= 20) {
      return clamped;
    }
  }
  return clampAndCollide(
    30 + Math.random() * (WORLD_WIDTH - 60),
    42 + Math.random() * (WORLD_HEIGHT - 64)
  );
}

/** Genera una pausa aleatoria en Idle entre 1.5 y 4.0 segundos. */
function randomZoruaPause(): number {
  return 1.5 + Math.random() * 2.5;
}

/** Dibuja la sombra y un frame de sprite pixel art anclado en la base (x, y). */
function drawCharacterSprite(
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

export function EeveeForestGame({ onBack }: EeveeForestGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const virtualDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const crouchToggleRef = useRef<boolean>(false);

  // Estado mutable compartido entre el bucle del canvas y los eventos de clic/teclado
  const eeveePosRef = useRef({ x: 176, y: 132 });
  const zoruaStateRef = useRef({
    x: 124,
    y: 120,
    direction: 'down' as FacingDirection,
    isMoving: false,
    target: null as { x: number; y: number } | null,
    pauseTimer: 1.8,
    walkTimer: 0,
    talkTimer: 0,
  });

  const [hideStatus, setHideStatus] = useState<HideStatus>({
    hidden: false,
    label: 'A la vista',
    detail: 'Paseando por el claro',
  });
  const [isCrouchingUi, setIsCrouchingUi] = useState(false);
  const [isNearZorua, setIsNearZorua] = useState(false);
  const [zoruaDialog, setZoruaDialog] = useState<ZoruaDialogPos | null>(null);

  function triggerZoruaTalk() {
    const zorua = zoruaStateRef.current;
    const eevee = eeveePosRef.current;
    zorua.isMoving = false;
    zorua.target = null;
    zorua.talkTimer = ZORUA_TALK_DURATION;

    const dx = eevee.x - zorua.x;
    const dy = eevee.y - zorua.y;
    if (Math.hypot(dx, dy) > 0.5) {
      zorua.direction = vectorToDirection(dx, dy);
    }

    const leftPct = Math.max(14, Math.min(86, (zorua.x / WORLD_WIDTH) * 100));
    const below = zorua.y < 58;
    const topPct = below
      ? ((zorua.y + 6) / WORLD_HEIGHT) * 100
      : ((zorua.y - 36) / WORLD_HEIGHT) * 100;

    setZoruaDialog({ leftPct, topPct, below });
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const groundCanvas = createGroundCanvas();
    const propSprites = createPropSprites();

    const sheetImg = new Image();
    sheetImg.src = '/eevee-sheet.png';
    let sheetReady = false;
    sheetImg.onload = () => {
      sheetReady = true;
    };

    const zoruaImg = new Image();
    zoruaImg.src = '/zorua-sheet.png';
    let zoruaReady = false;
    zoruaImg.onload = () => {
      zoruaReady = true;
    };

    const state = {
      x: eeveePosRef.current.x,
      y: eeveePosRef.current.y,
      direction: 'down' as FacingDirection,
      lastHorizontal: 'left' as 'left' | 'right',
      isMoving: false,
      animTime: 0,
      lastHideKey: '',
      lastNearZorua: false,
    };

    function getKeyboardInput() {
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

      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
        const zorua = zoruaStateRef.current;
        const dist = Math.hypot(state.x - zorua.x, state.y - zorua.y);
        if (dist <= ZORUA_INTERACT_RADIUS) {
          e.preventDefault();
          triggerZoruaTalk();
        }
        return;
      }

      if (e.code === 'Space' && !e.repeat) {
        crouchToggleRef.current = !crouchToggleRef.current;
        if (crouchToggleRef.current) {
          targetRef.current = null;
        }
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

      // 1. Movimiento de Eevee (teclado / cruceta o destino por clic)
      let { dx, dy } = getKeyboardInput();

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

        const nextPos = clampAndCollide(
          state.x + nx * EEVEE_SPEED * dt,
          state.y + ny * EEVEE_SPEED * dt
        );

        // Si el jugador queda atascado contra un obstáculo y venía por clic, cancelar destino
        const movedDist = Math.hypot(nextPos.x - state.x, nextPos.y - state.y);
        if (targetRef.current && movedDist < 0.08) {
          targetRef.current = null;
        }

        state.x = nextPos.x;
        state.y = nextPos.y;
        state.isMoving = true;
        state.direction = vectorToDirection(nx, ny);
        if (nx < -0.15) state.lastHorizontal = 'left';
        else if (nx > 0.15) state.lastHorizontal = 'right';
      } else {
        state.isMoving = false;
      }

      eeveePosRef.current.x = state.x;
      eeveePosRef.current.y = state.y;

      // 1b. Comportamiento autónomo de Zorua (caminar por el claro / pausas en Idle / hablar)
      const zorua = zoruaStateRef.current;
      if (zorua.talkTimer > 0) {
        zorua.talkTimer = Math.max(0, zorua.talkTimer - dt);
        zorua.isMoving = false;
        const lookDx = state.x - zorua.x;
        const lookDy = state.y - zorua.y;
        if (Math.hypot(lookDx, lookDy) > 0.5) {
          zorua.direction = vectorToDirection(lookDx, lookDy);
        }
        if (zorua.talkTimer === 0) {
          zorua.pauseTimer = randomZoruaPause();
          setZoruaDialog(null);
        }
      } else if (zorua.target) {
        const zx = zorua.target.x - zorua.x;
        const zy = zorua.target.y - zorua.y;
        const dist = Math.hypot(zx, zy);
        zorua.walkTimer -= dt;

        if (dist <= 2.5 || zorua.walkTimer <= 0) {
          zorua.target = null;
          zorua.isMoving = false;
          zorua.pauseTimer = randomZoruaPause();
        } else {
          const nx = zx / dist;
          const ny = zy / dist;
          const nextPos = clampAndCollide(
            zorua.x + nx * ZORUA_SPEED * dt,
            zorua.y + ny * ZORUA_SPEED * dt
          );
          const movedDist = Math.hypot(nextPos.x - zorua.x, nextPos.y - zorua.y);
          zorua.x = nextPos.x;
          zorua.y = nextPos.y;
          zorua.direction = vectorToDirection(nx, ny);

          if (movedDist < 0.05) {
            // Si choca con un tronco o el estanque, pasa a Idle y elegirá otro rumbo luego
            zorua.target = null;
            zorua.isMoving = false;
            zorua.pauseTimer = randomZoruaPause();
          } else {
            zorua.isMoving = true;
          }
        }
      } else {
        zorua.isMoving = false;
        zorua.pauseTimer -= dt;
        if (zorua.pauseTimer <= 0) {
          zorua.target = pickZoruaTarget(zorua.x, zorua.y);
          zorua.walkTimer = 2.0 + Math.random() * 1.8;
        }
      }

      // Comprobar cercanía entre Eevee y Zorua para el indicador discreto
      const nearZorua = Math.hypot(state.x - zorua.x, state.y - zorua.y) <= ZORUA_INTERACT_RADIUS;
      if (nearZorua !== state.lastNearZorua) {
        state.lastNearZorua = nearZorua;
        setIsNearZorua(nearZorua);
      }

      const isCrouching = crouchToggleRef.current && !state.isMoving;
      const cover = findHidingCover(state.x, state.y);

      const nextStatusKey = cover
        ? `cover:${cover.kind}`
        : isCrouching
          ? 'crouch'
          : 'open';

      if (nextStatusKey !== state.lastHideKey) {
        state.lastHideKey = nextStatusKey;
        if (cover) {
          const isBush = cover.kind === 'bush' || cover.kind === 'berry-bush';
          setHideStatus({
            hidden: true,
            label: 'Escondido',
            detail: isBush ? 'Detrás de un arbusto' : 'Detrás de un árbol',
          });
        } else if (isCrouching) {
          setHideStatus({
            hidden: true,
            label: 'Escondido',
            detail: 'Agachado entre la hierba',
          });
        } else {
          setHideStatus({
            hidden: false,
            label: 'A la vista',
            detail: 'Paseando por el claro',
          });
        }
      }

      // 2. Renderizado pixel art
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, WORLD_WIDTH * WORLD_RENDER_SCALE, WORLD_HEIGHT * WORLD_RENDER_SCALE);
      ctx.setTransform(WORLD_RENDER_SCALE, 0, 0, WORLD_RENDER_SCALE, 0, 0);
      ctx.drawImage(groundCanvas, 0, 0);

      // Reflejos animados en el estanque
      const shimmerShift = Math.floor(state.animTime * 2) % 2;
      ctx.fillStyle = '#9bd5f7';
      ctx.fillRect(FOREST_POND.cx - 10 + shimmerShift * 2, FOREST_POND.cy - 4, 6, 1);
      ctx.fillRect(FOREST_POND.cx + 4 - shimmerShift * 2, FOREST_POND.cy + 3, 5, 1);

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

      // 3. Y-sorting: árboles, arbustos, tocones, Eevee y Zorua ordenados por su Y base
      type RenderEntity =
        | { type: 'eevee'; sortY: number }
        | { type: 'zorua'; sortY: number }
        | { type: 'prop'; sortY: number; prop: ForestProp };

      const entities: RenderEntity[] = [
        { type: 'eevee', sortY: state.y },
        { type: 'zorua', sortY: zorua.y },
      ];
      for (const prop of FOREST_PROPS) {
        entities.push({ type: 'prop', sortY: prop.y, prop });
      }
      entities.sort((a, b) => a.sortY - b.sortY);

      for (const entity of entities) {
        if (entity.type === 'prop') {
          const sprite = propSprites[entity.prop.kind];
          const drawX = Math.round(entity.prop.x - sprite.width / 2);
          const drawY = Math.round(entity.prop.y - sprite.height + 4);
          ctx.drawImage(sprite, drawX, drawY);
        } else if (entity.type === 'eevee') {
          if (sheetReady) {
            const { frame, flipX } = resolveEeveeSprite({
              direction: state.direction,
              isMoving: state.isMoving,
              isCrouching,
              animTime: state.animTime,
              lastHorizontal: state.lastHorizontal,
            });
            drawCharacterSprite(ctx, sheetImg, frame, state.x, state.y, flipX);
          }
        } else {
          if (zoruaReady) {
            const { frame, flipX } = resolveZoruaSprite({
              direction: zorua.direction,
              isMoving: zorua.isMoving,
              animTime: state.animTime,
            });
            drawCharacterSprite(ctx, zoruaImg, frame, zorua.x, zorua.y, flipX);
          }
        }
      }

      // 4. Luciérnagas suaves sobre el claro
      for (const fly of FIREFLIES) {
        const fx = Math.round(fly.baseX + Math.sin(state.animTime * fly.speed + fly.phase) * 8);
        const fy = Math.round(fly.baseY + Math.cos(state.animTime * fly.speed * 1.3 + fly.phase) * 5);
        const bright = Math.sin(state.animTime * 3 + fly.phase) > 0;
        ctx.fillStyle = bright ? 'rgba(253, 224, 71, 0.85)' : 'rgba(253, 224, 71, 0.35)';
        ctx.fillRect(fx, fy, 2, 2);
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
  }, []);

  function handleCanvasPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const wy = ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;

    // Si el clic cae directamente sobre Zorua, interactuar en lugar de mover a Eevee
    const zorua = zoruaStateRef.current;
    const hitZorua =
      Math.abs(wx - zorua.x) <= 18 && wy >= zorua.y - 36 && wy <= zorua.y + 4;
    if (hitZorua) {
      triggerZoruaTalk();
      return;
    }

    crouchToggleRef.current = false;
    setIsCrouchingUi(false);
    targetRef.current = clampAndCollide(wx, wy);
  }

  function setVirtualDir(dx: number, dy: number) {
    if (dx !== 0 || dy !== 0) {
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
    if (crouchToggleRef.current) {
      targetRef.current = null;
    }
    setIsCrouchingUi(crouchToggleRef.current);
  }

  return (
    <section className="eevee-forest-shell retro-panel">
      <div className="eevee-forest-header">
        <div className="eevee-forest-title-group">
          <button type="button" className="retro-btn btn-secondary" onClick={onBack}>
            ← Volver al Pokédle
          </button>
          <div>
            <h2>Claro de Eevee</h2>
            <p className="eevee-forest-sub">
              Pasea por el bosque y escóndete detrás de los árboles y arbustos
            </p>
          </div>
        </div>

        <div className="eevee-status-group" aria-live="polite">
          <span className={`stat-pill ${hideStatus.hidden ? 'pill-hidden-ok' : 'pill-visible'}`}>
            {hideStatus.hidden ? '🌿 ' : '👀 '}
            <strong>{hideStatus.label}</strong> · {hideStatus.detail}
          </span>
        </div>
      </div>

      <div className="eevee-canvas-frame">
        <canvas
          ref={canvasRef}
          width={WORLD_WIDTH * WORLD_RENDER_SCALE}
          height={WORLD_HEIGHT * WORLD_RENDER_SCALE}
          className="eevee-forest-canvas"
          onPointerDown={handleCanvasPointerDown}
          aria-label="Claro del bosque de Eevee: usa WASD, flechas o haz clic para moverte; pulsa E o haz clic en Zorua para hablar"
        />

        {zoruaDialog && (
          <div
            className={`zorua-speech-bubble ${zoruaDialog.below ? 'is-below' : ''}`}
            style={{
              left: `${zoruaDialog.leftPct}%`,
              top: `${zoruaDialog.topPct}%`,
            }}
            role="status"
            aria-live="polite"
          >
            The game
          </div>
        )}

        {isNearZorua && !zoruaDialog && (
          <div className="zorua-interact-hint" aria-live="polite">
            Pulsa <kbd>E</kbd> o haz clic en Zorua
          </div>
        )}
      </div>

      <div className="eevee-forest-footer">
        <div className="eevee-controls-hint">
          <span>
            <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> o <strong>Flechas</strong> para
            caminar
          </span>
          <span>
            <kbd>Espacio</kbd> para agacharte
          </span>
          <span>
            <kbd>E</kbd> / <kbd>Enter</kbd> o <strong>clic en Zorua</strong> para hablar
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
    </section>
  );
}
