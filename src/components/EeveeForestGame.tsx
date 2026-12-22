import { useEffect, useRef, useState } from 'react';
import {
  resolveEeveeSprite,
  vectorToDirection,
  type FacingDirection,
} from './eevee/eeveeSprites';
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

const EEVEE_SPEED = 72; // píxeles lógicos por segundo

const FIREFLIES = [
  { baseX: 74, baseY: 72, phase: 0.4, speed: 1.1 },
  { baseX: 162, baseY: 102, phase: 1.7, speed: 0.9 },
  { baseX: 244, baseY: 94, phase: 2.8, speed: 1.3 },
  { baseX: 128, baseY: 158, phase: 4.1, speed: 1.0 },
  { baseX: 266, baseY: 150, phase: 5.2, speed: 1.2 },
];

export function EeveeForestGame({ onBack }: EeveeForestGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const virtualDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const crouchToggleRef = useRef<boolean>(false);

  const [hideStatus, setHideStatus] = useState<HideStatus>({
    hidden: false,
    label: 'A la vista',
    detail: 'Paseando por el claro',
  });
  const [isCrouchingUi, setIsCrouchingUi] = useState(false);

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

    const state = {
      x: 176,
      y: 132,
      direction: 'down' as FacingDirection,
      lastHorizontal: 'left' as 'left' | 'right',
      isMoving: false,
      animTime: 0,
      lastHideKey: '',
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

      // 1. Calcular vector de movimiento (teclado / cruceta o destino por clic)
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
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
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

      // 3. Y-sorting: árboles, arbustos, tocones y Eevee ordenados por su coordenada Y base
      type RenderEntity =
        | { type: 'eevee'; sortY: number }
        | { type: 'prop'; sortY: number; prop: ForestProp };

      const entities: RenderEntity[] = [{ type: 'eevee', sortY: state.y }];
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
        } else {
          // Sombra bajo Eevee
          const ex = Math.round(state.x);
          const ey = Math.round(state.y);
          ctx.fillStyle = 'rgba(18, 42, 18, 0.35)';
          ctx.fillRect(ex - 5, ey - 2, 10, 3);
          ctx.fillRect(ex - 4, ey - 3, 8, 1);

          if (sheetReady) {
            const { frame, flipX } = resolveEeveeSprite({
              direction: state.direction,
              isMoving: state.isMoving,
              isCrouching,
              animTime: state.animTime,
              lastHorizontal: state.lastHorizontal,
            });

            if (flipX) {
              ctx.save();
              ctx.translate(ex, ey);
              ctx.scale(-1, 1);
              ctx.drawImage(
                sheetImg,
                frame.x,
                frame.y,
                frame.w,
                frame.h,
                Math.round(-frame.w / 2),
                -frame.h,
                frame.w,
                frame.h
              );
              ctx.restore();
            } else {
              ctx.drawImage(
                sheetImg,
                frame.x,
                frame.y,
                frame.w,
                frame.h,
                Math.round(ex - frame.w / 2),
                ey - frame.h,
                frame.w,
                frame.h
              );
            }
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
          width={WORLD_WIDTH}
          height={WORLD_HEIGHT}
          className="eevee-forest-canvas"
          onPointerDown={handleCanvasPointerDown}
          aria-label="Claro del bosque de Eevee: usa WASD, flechas o haz clic para moverte"
        />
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
            <strong>Clic / toque</strong> en el claro para ir a un punto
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
