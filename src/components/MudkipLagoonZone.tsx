import { useEffect, useRef, useState } from 'react';
import {
  resolveEeveeSprite,
  vectorToDirection,
  type FacingDirection,
  type SpriteFrame,
} from './eevee/eeveeSprites';
import { resolveMudkipSprite } from './eevee/mudkipSprites';
import { createPropSprites, type PropKind } from './eevee/forestAssets';
import {
  createLagoonGroundCanvas,
  HOST_MUDKIP_POS,
  LAGOON_NORTH_EXIT,
  LAGOON_PROPS,
  moveInLagoon,
  renderLagoonRockSprite,
  renderReedsSprite,
  SWIMMER_ZONES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type LagoonProp,
} from './eevee/lagoonAssets';

interface MudkipLagoonZoneProps {
  onReturnToForest: () => void;
  onOpenLilypadGame: () => void;
}

interface OverlayPos {
  leftPct: number;
  topPct: number;
  below: boolean;
}

interface DialogState extends OverlayPos {
  text: string;
}

interface SwimmingMudkip {
  id: string;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  target: { x: number; y: number } | null;
  direction: FacingDirection;
  isMoving: boolean;
  pauseTimer: number;
  speed: number;
}

const EEVEE_SPEED = 72;
const MUDKIP_INTERACT_RADIUS = 46;
const WORLD_RENDER_SCALE = 3;
const CHARACTER_PIXEL_SCALE = 4;

const MUDKIP_PHRASES = [
  '¡Mudkip, kip! ¿Te gustan los nenúfares?',
  '¡El agua de la laguna está súper fresquita hoy!',
  '¡Si saltas hasta 2 nenúfares seguidos nunca te quedarás atrapado!',
  '¡Kip, kip! Mis amigos adoran nadar aquí todo el día.',
];

function computeOverlayPos(wx: number, wy: number, belowThreshold = 68): OverlayPos {
  const leftPct = Math.max(18, Math.min(82, (wx / WORLD_WIDTH) * 100));
  const below = wy < belowThreshold;
  const topPct = below ? ((wy + 6) / WORLD_HEIGHT) * 100 : ((wy - 34) / WORLD_HEIGHT) * 100;
  return { leftPct, topPct, below };
}

function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  frame: SpriteFrame,
  x: number,
  y: number,
  flipX: boolean,
  inWater = false,
  animTime = 0
) {
  const px = Math.round(x * WORLD_RENDER_SCALE);
  const py = Math.round(y * WORLD_RENDER_SCALE);
  const drawW = frame.w * CHARACTER_PIXEL_SCALE;
  const drawH = frame.h * CHARACTER_PIXEL_SCALE;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;

  if (inWater) {
    // Onditas suaves alrededor de Mudkip nadando
    const ripple = Math.floor(animTime * 3) % 2;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.fillRect(
      px - (8 + ripple) * WORLD_RENDER_SCALE,
      py - 2 * WORLD_RENDER_SCALE,
      (16 + ripple * 2) * WORLD_RENDER_SCALE,
      WORLD_RENDER_SCALE
    );
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.fillRect(
      px - (6 + ripple) * WORLD_RENDER_SCALE,
      py,
      (12 + ripple * 2) * WORLD_RENDER_SCALE,
      WORLD_RENDER_SCALE
    );
  } else {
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
  }

  const bobY = inWater ? Math.round(Math.sin(animTime * 4 + x * 0.1) * 1.5) * WORLD_RENDER_SCALE : 0;

  if (flipX) {
    ctx.translate(px, py + bobY);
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
      py + bobY - drawH,
      drawW,
      drawH
    );
  }
  ctx.restore();
}

export function MudkipLagoonZone({
  onReturnToForest,
  onOpenLilypadGame,
}: MudkipLagoonZoneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const virtualDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const crouchToggleRef = useRef<boolean>(false);
  const exitedRef = useRef<boolean>(false);

  const eeveePosRef = useRef({ x: 180, y: 36 });
  const hostDirRef = useRef<FacingDirection>('down');
  const menuOpenRef = useRef(false);
  const talkTimerRef = useRef(0);
  const phraseIndexRef = useRef(0);

  const [isCrouchingUi, setIsCrouchingUi] = useState(false);
  const [nearHostMudkip, setNearHostMudkip] = useState(false);
  const [menuPos, setMenuPos] = useState<OverlayPos | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  function faceHostTowardEevee() {
    const dx = eeveePosRef.current.x - HOST_MUDKIP_POS.x;
    const dy = eeveePosRef.current.y - HOST_MUDKIP_POS.y;
    if (Math.hypot(dx, dy) > 0.5) {
      hostDirRef.current = vectorToDirection(dx, dy);
    }
  }

  function openMudkipMenu() {
    if (menuOpenRef.current) return;
    menuOpenRef.current = true;
    talkTimerRef.current = 0;
    faceHostTowardEevee();
    setDialog(null);
    setMenuPos(computeOverlayPos(HOST_MUDKIP_POS.x, HOST_MUDKIP_POS.y, 78));
  }

  function closeMudkipMenu() {
    if (!menuOpenRef.current) return;
    menuOpenRef.current = false;
    setMenuPos(null);
  }

  function handleTalkToMudkip() {
    menuOpenRef.current = false;
    setMenuPos(null);
    faceHostTowardEevee();
    const text = MUDKIP_PHRASES[phraseIndexRef.current % MUDKIP_PHRASES.length];
    phraseIndexRef.current += 1;
    talkTimerRef.current = 3.8;
    setDialog({
      ...computeOverlayPos(HOST_MUDKIP_POS.x, HOST_MUDKIP_POS.y, 64),
      text,
    });
  }

  function handleStartLilypadGame() {
    menuOpenRef.current = false;
    setMenuPos(null);
    setDialog(null);
    keysRef.current.clear();
    virtualDirRef.current = { dx: 0, dy: 0 };
    targetRef.current = null;
    onOpenLilypadGame();
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    exitedRef.current = false;

    const groundCanvas = createLagoonGroundCanvas();
    const forestSprites = createPropSprites();
    const rockSprite = renderLagoonRockSprite();
    const reedsSprite = renderReedsSprite();

    const eeveeImg = new Image();
    eeveeImg.src = '/eevee-sheet.png';
    let eeveeReady = false;
    eeveeImg.onload = () => {
      eeveeReady = true;
    };

    const mudkipImg = new Image();
    mudkipImg.src = '/mudkip-sheet.png';
    let mudkipReady = false;
    mudkipImg.onload = () => {
      mudkipReady = true;
    };

    const swimmers: SwimmingMudkip[] = SWIMMER_ZONES.map((z, idx) => ({
      id: z.id,
      x: z.startX,
      y: z.startY,
      minX: z.minX,
      maxX: z.maxX,
      minY: z.minY,
      maxY: z.maxY,
      target: null,
      direction: idx % 2 === 0 ? 'right' : 'left',
      isMoving: false,
      pauseTimer: 0.4 + idx * 0.5,
      speed: 20 + (idx % 3) * 4,
    }));

    const state = {
      x: eeveePosRef.current.x,
      y: eeveePosRef.current.y,
      direction: 'down' as FacingDirection,
      lastHorizontal: 'left' as 'left' | 'right',
      isMoving: false,
      animTime: 0,
      lastNear: false,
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
        if (menuOpenRef.current) {
          e.preventDefault();
          closeMudkipMenu();
        }
        return;
      }

      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
        const dist = Math.hypot(state.x - HOST_MUDKIP_POS.x, state.y - HOST_MUDKIP_POS.y);
        if (!menuOpenRef.current && dist <= MUDKIP_INTERACT_RADIUS) {
          e.preventDefault();
          openMudkipMenu();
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
        if (menuOpenRef.current) {
          closeMudkipMenu();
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

        const nextPos = moveInLagoon(
          state.x,
          state.y,
          state.x + nx * EEVEE_SPEED * dt,
          state.y + ny * EEVEE_SPEED * dt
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

        // Comprobar transición automática de vuelta al Claro de Eevee por el sendero norte
        if (
          !exitedRef.current &&
          state.y <= LAGOON_NORTH_EXIT.triggerY &&
          state.x >= LAGOON_NORTH_EXIT.minX &&
          state.x <= LAGOON_NORTH_EXIT.maxX &&
          ny < -0.2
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

      // 2. Actualizar Mudkips nadadores
      for (const m of swimmers) {
        if (m.target) {
          const mx = m.target.x - m.x;
          const my = m.target.y - m.y;
          const dist = Math.hypot(mx, my);
          if (dist <= 2) {
            m.target = null;
            m.isMoving = false;
            m.pauseTimer = 1.0 + Math.random() * 2.0;
          } else {
            const nx = mx / dist;
            const ny = my / dist;
            m.x += nx * m.speed * dt;
            m.y += ny * m.speed * dt;
            m.direction = vectorToDirection(nx, ny);
            m.isMoving = true;
          }
        } else {
          m.isMoving = false;
          m.pauseTimer -= dt;
          if (m.pauseTimer <= 0) {
            m.target = {
              x: m.minX + Math.random() * (m.maxX - m.minX),
              y: m.minY + Math.random() * (m.maxY - m.minY),
            };
          }
        }
      }

      // 3. Globo de diálogo y cercanía al Mudkip anfitrión
      if (talkTimerRef.current > 0) {
        talkTimerRef.current = Math.max(0, talkTimerRef.current - dt);
        if (talkTimerRef.current === 0) {
          setDialog(null);
        }
      }

      const distHost = Math.hypot(state.x - HOST_MUDKIP_POS.x, state.y - HOST_MUDKIP_POS.y);
      const isNear = distHost <= MUDKIP_INTERACT_RADIUS;
      if (isNear !== state.lastNear) {
        state.lastNear = isNear;
        setNearHostMudkip(isNear);
      }

      // 4. Renderizado
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, WORLD_WIDTH * WORLD_RENDER_SCALE, WORLD_HEIGHT * WORLD_RENDER_SCALE);
      ctx.setTransform(WORLD_RENDER_SCALE, 0, 0, WORLD_RENDER_SCALE, 0, 0);

      // Fondo estático de la laguna
      ctx.drawImage(groundCanvas, 0, 0);

      // Ondas animadas suaves sobre el agua
      const waveShift = Math.floor(state.animTime * 2) % 2;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
      const waves: [number, number, number][] = [
        [82, 70, 8],
        [142, 92, 6],
        [232, 82, 8],
        [292, 102, 7],
        [48, 174, 8],
        [144, 152, 7],
        [214, 152, 7],
        [306, 174, 8],
        [176, 198, 9],
      ];
      for (let i = 0; i < waves.length; i++) {
        const [wx, wy, ww] = waves[i];
        const off = (i % 2 === 0 ? waveShift : -waveShift) * 2;
        ctx.fillRect(wx + off, wy, ww, 1);
      }

      // Señal sutil en el borde superior del sendero ("▲ Claro")
      const arrowBounce = Math.floor(state.animTime * 2.5) % 2;
      ctx.fillStyle = 'rgba(17, 24, 39, 0.55)';
      ctx.fillRect(160, 4, 40, 11);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▲ Claro', 180, 12 - arrowBounce);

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

      // 5. Y-sorting de entidades (Eevee, Mudkips nadadores, Mudkip anfitrión y props)
      type RenderEntity =
        | { type: 'eevee'; sortY: number }
        | { type: 'host-mudkip'; sortY: number }
        | { type: 'swimmer'; sortY: number; swimmer: SwimmingMudkip }
        | { type: 'prop'; sortY: number; prop: LagoonProp };

      const entities: RenderEntity[] = [
        { type: 'eevee', sortY: state.y },
        { type: 'host-mudkip', sortY: HOST_MUDKIP_POS.y },
      ];
      for (const s of swimmers) {
        entities.push({ type: 'swimmer', sortY: s.y, swimmer: s });
      }
      for (const prop of LAGOON_PROPS) {
        entities.push({ type: 'prop', sortY: prop.y, prop });
      }
      entities.sort((a, b) => a.sortY - b.sortY);

      const isCrouching = crouchToggleRef.current && !state.isMoving;

      for (const entity of entities) {
        if (entity.type === 'prop') {
          let sprite: HTMLCanvasElement;
          if (entity.prop.kind === 'rock') sprite = rockSprite;
          else if (entity.prop.kind === 'reeds') sprite = reedsSprite;
          else sprite = forestSprites[entity.prop.kind as PropKind];
          const drawX = Math.round(entity.prop.x - sprite.width / 2);
          const drawY = Math.round(entity.prop.y - sprite.height + 4);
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
            drawCharacterSprite(ctx, eeveeImg, frame, state.x, state.y, flipX);
          }
        } else if (entity.type === 'host-mudkip') {
          if (mudkipReady) {
            const { frame, flipX } = resolveMudkipSprite({
              direction: hostDirRef.current,
              isMoving: false,
              animTime: state.animTime,
            });
            drawCharacterSprite(
              ctx,
              mudkipImg,
              frame,
              HOST_MUDKIP_POS.x,
              HOST_MUDKIP_POS.y,
              flipX
            );
            // Pequeño indicador "!" sutil cuando Eevee está cerca y no hay menú abierto
            if (isNear && !menuOpenRef.current) {
              const bob = Math.floor(state.animTime * 3) % 2;
              ctx.fillStyle = '#fde047';
              ctx.fillRect(HOST_MUDKIP_POS.x - 4, HOST_MUDKIP_POS.y - 35 - bob, 8, 9);
              ctx.fillStyle = '#111111';
              ctx.fillRect(HOST_MUDKIP_POS.x - 1, HOST_MUDKIP_POS.y - 34 - bob, 2, 4);
              ctx.fillRect(HOST_MUDKIP_POS.x - 1, HOST_MUDKIP_POS.y - 29 - bob, 2, 2);
            }
          }
        } else {
          if (mudkipReady) {
            const { frame, flipX } = resolveMudkipSprite({
              direction: entity.swimmer.direction,
              isMoving: entity.swimmer.isMoving,
              animTime: state.animTime,
            });
            drawCharacterSprite(
              ctx,
              mudkipImg,
              frame,
              entity.swimmer.x,
              entity.swimmer.y,
              flipX,
              true,
              state.animTime
            );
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

    if (menuOpenRef.current) {
      closeMudkipMenu();
    }

    // Clic sobre el Mudkip anfitrión
    const hitHost =
      Math.abs(wx - HOST_MUDKIP_POS.x) <= 20 &&
      wy >= HOST_MUDKIP_POS.y - 34 &&
      wy <= HOST_MUDKIP_POS.y + 8;

    if (hitHost) {
      openMudkipMenu();
      return;
    }

    crouchToggleRef.current = false;
    setIsCrouchingUi(false);
    targetRef.current = { x: wx, y: wy };
  }

  function setVirtualDir(dx: number, dy: number) {
    if (dx !== 0 || dy !== 0) {
      if (menuOpenRef.current) closeMudkipMenu();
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
        <div className="eevee-canvas-frame lagoon-canvas-frame">
          <canvas
            ref={canvasRef}
            width={WORLD_WIDTH * WORLD_RENDER_SCALE}
            height={WORLD_HEIGHT * WORLD_RENDER_SCALE}
            className="eevee-forest-canvas"
            onPointerDown={handleCanvasPointerDown}
            aria-label="Laguna de Mudkip: camina por las piedras y nenúfares; pulsa E o haz clic en Mudkip para hablar o jugar al minijuego de nenúfares"
          />

          {menuPos && (
            <div
              className={`zorua-action-menu ${menuPos.below ? 'is-below' : ''}`}
              style={{
                left: `${menuPos.leftPct}%`,
                top: `${menuPos.topPct}%`,
              }}
              role="dialog"
              aria-label="Opciones de interacción con Mudkip"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="zorua-action-menu-head">
                <span>Mudkip</span>
                <button
                  type="button"
                  className="zorua-menu-close"
                  onClick={closeMudkipMenu}
                  aria-label="Cerrar menú"
                >
                  ✕
                </button>
              </div>
              <div className="zorua-action-menu-buttons">
                <button
                  type="button"
                  className="retro-btn btn-secondary zorua-menu-btn"
                  onClick={handleTalkToMudkip}
                >
                  Hablar
                </button>
                <button
                  type="button"
                  className="retro-btn btn-primary zorua-menu-btn"
                  onClick={handleStartLilypadGame}
                >
                  Juego de nenúfares (4×4)
                </button>
              </div>
            </div>
          )}

          {dialog && (
            <div
              className={`zorua-speech-bubble ${dialog.below ? 'is-below' : ''}`}
              style={{
                left: `${dialog.leftPct}%`,
                top: `${dialog.topPct}%`,
              }}
              role="status"
              aria-live="polite"
            >
              {dialog.text}
            </div>
          )}

          {nearHostMudkip && !dialog && !menuPos && (
            <div className="zorua-interact-hint" aria-live="polite">
              Pulsa <kbd>E</kbd> o haz clic en Mudkip
            </div>
          )}
        </div>
      </div>

      <div className="eevee-forest-footer">
        <div className="eevee-controls-hint">
          <span>
            <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> o <strong>Flechas</strong> para
            cruzar por piedras y nenúfares
          </span>
          <span>
            <kbd>E</kbd> / <kbd>Enter</kbd> o <strong>clic en Mudkip</strong> para jugar
          </span>
          <span>
            Sube por el sendero norte para volver al <strong>Claro</strong>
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
