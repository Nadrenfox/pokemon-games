import { useCallback, useEffect, useRef, useState } from 'react';
import {
  resolveEeveeSprite,
  vectorToDirection,
  type FacingDirection,
  type SpriteFrame,
} from './eevee/eeveeSprites';
import { resolveMudkipSprite } from './eevee/mudkipSprites';
import { PokeCoinIcon } from './PokeCoinIcon';

interface LilypadGameProps {
  onBackToLagoon: () => void;
  onEarnPesos?: (amount: number) => void;
}

type PadStatus = 'intact' | 'wobbling' | 'missing';
type GamePhase = 'ready' | 'playing' | 'gameover';
type LoseReason = 'water' | 'bomb' | null;

interface PadCell {
  row: number;
  col: number;
  status: PadStatus;
  timer: number;
  maxTimer: number;
  hasCoin: boolean;
  hasBomb: boolean;
  bombWarningTimer: number;
  bombTimer: number;
  respawnPop: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

const LOGIC_WIDTH = 360;
const LOGIC_HEIGHT = 220;
const RENDER_SCALE = 3; // 1080 x 660
const SPRITE_SCALE = 4; // 4x4 px por píxel de sprite

const GRID_ROWS = 4;
const GRID_COLS = 4;
const GRID_ORIGIN_X = 96;
const GRID_ORIGIN_Y = 46;
const CELL_STEP_X = 56;
const CELL_STEP_Y = 44;
const PAD_RX = 20;
const PAD_RY = 14;
const JUMP_DURATION = 0.17;
const MIN_INTACT_PADS = 7;
const REWARD_MULTIPLIER = 3;
const BOMB_WARNING_DURATION = 1.4;

function getCellCenter(row: number, col: number): { x: number; y: number } {
  return {
    x: GRID_ORIGIN_X + col * CELL_STEP_X,
    y: GRID_ORIGIN_Y + row * CELL_STEP_Y,
  };
}

function isReachableCell(fromR: number, fromC: number, toR: number, toC: number): boolean {
  if (toR < 0 || toR >= GRID_ROWS || toC < 0 || toC >= GRID_COLS) return false;
  if (fromR === toR && fromC === toC) return false;
  return Math.max(Math.abs(toR - fromR), Math.abs(toC - fromC)) <= 2;
}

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

function drawLotus(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#db2777';
  ctx.fillRect(x - 2, y, 5, 2);
  ctx.fillRect(x - 1, y - 2, 3, 4);
  ctx.fillStyle = '#f9a8d4';
  ctx.fillRect(x - 1, y - 1, 3, 2);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(x, y, 1, 1);
}

/** Fondo estático de la laguna vista desde arriba para el minijuego 4x4. */
function createLilypadArenaBg(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = LOGIC_WIDTH;
  c.height = LOGIC_HEIGHT;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Agua cristalina
  ctx.fillStyle = '#1b6ca8';
  ctx.fillRect(0, 0, LOGIC_WIDTH, LOGIC_HEIGHT);
  drawPixelEllipse(ctx, 180, 112, 146, 92, '#2782bf');
  drawPixelEllipse(ctx, 180, 112, 120, 74, '#3699d4');

  // Orillas verdes izquierda y derecha (donde observan los Mudkips)
  ctx.fillStyle = '#c5a46c';
  ctx.fillRect(0, 0, 52, LOGIC_HEIGHT);
  ctx.fillRect(LOGIC_WIDTH - 52, 0, 52, LOGIC_HEIGHT);
  ctx.fillStyle = '#4e9a45';
  ctx.fillRect(0, 0, 46, LOGIC_HEIGHT);
  ctx.fillRect(LOGIC_WIDTH - 46, 0, 46, LOGIC_HEIGHT);

  // Esquinas redondeadas en las orillas
  drawPixelEllipse(ctx, 44, 24, 24, 26, '#c5a46c');
  drawPixelEllipse(ctx, 40, 22, 22, 24, '#4e9a45');
  drawPixelEllipse(ctx, LOGIC_WIDTH - 44, 24, 24, 26, '#c5a46c');
  drawPixelEllipse(ctx, LOGIC_WIDTH - 40, 22, 22, 24, '#4e9a45');
  drawPixelEllipse(ctx, 44, LOGIC_HEIGHT - 20, 24, 24, '#c5a46c');
  drawPixelEllipse(ctx, 40, LOGIC_HEIGHT - 18, 22, 22, '#4e9a45');
  drawPixelEllipse(ctx, LOGIC_WIDTH - 44, LOGIC_HEIGHT - 20, 24, 24, '#c5a46c');
  drawPixelEllipse(ctx, LOGIC_WIDTH - 40, LOGIC_HEIGHT - 18, 22, 22, '#4e9a45');

  // Borde superior e inferior fino de césped
  ctx.fillStyle = '#c5a46c';
  ctx.fillRect(0, 0, LOGIC_WIDTH, 16);
  ctx.fillRect(0, LOGIC_HEIGHT - 14, LOGIC_WIDTH, 14);
  ctx.fillStyle = '#448b3c';
  ctx.fillRect(0, 0, LOGIC_WIDTH, 12);
  ctx.fillRect(0, LOGIC_HEIGHT - 10, LOGIC_WIDTH, 10);

  // Textura de hierba en las orillas laterales
  for (let y = 4; y < LOGIC_HEIGHT - 4; y += 6) {
    for (const x of [10, 22, 34, LOGIC_WIDTH - 38, LOGIC_WIDTH - 24, LOGIC_WIDTH - 12]) {
      if ((x + y) % 12 === 0) {
        ctx.fillStyle = '#5cab50';
        ctx.fillRect(x, y, 3, 2);
      }
    }
  }

  // Rocas decorativas en las esquinas
  const rocks: [number, number][] = [
    [22, 54],
    [28, 166],
    [LOGIC_WIDTH - 26, 56],
    [LOGIC_WIDTH - 24, 168],
  ];
  for (const [rx, ry] of rocks) {
    drawPixelEllipse(ctx, rx, ry, 8, 5, '#334155');
    drawPixelEllipse(ctx, rx, ry - 1, 7, 4, '#64748b');
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(rx - 3, ry - 3, 4, 2);
  }

  // Juncos y flores de loto en las orillas
  const reeds: [number, number][] = [
    [48, 72],
    [48, 148],
    [LOGIC_WIDTH - 50, 76],
    [LOGIC_WIDTH - 50, 150],
  ];
  for (const [rx, ry] of reeds) {
    ctx.fillStyle = '#14532d';
    ctx.fillRect(rx, ry - 8, 2, 12);
    ctx.fillRect(rx + 4, ry - 5, 2, 9);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(rx, ry - 11, 2, 4);
    ctx.fillRect(rx + 4, ry - 8, 2, 4);
  }

  drawLotus(ctx, 64, 28);
  drawLotus(ctx, LOGIC_WIDTH - 66, 28);
  drawLotus(ctx, 66, LOGIC_HEIGHT - 24);
  drawLotus(ctx, LOGIC_WIDTH - 64, LOGIC_HEIGHT - 24);

  return c;
}

function drawCoin(ctx: CanvasRenderingContext2D, cx: number, cy: number, animTime: number) {
  const bob = Math.round(Math.sin(animTime * 5 + cx * 0.2) * 1.5);
  const y = cy - 7 + bob;
  // Sombra
  ctx.fillStyle = 'rgba(17, 24, 39, 0.35)';
  ctx.fillRect(cx - 4, cy + 1, 8, 2);
  // Borde oscuro
  ctx.fillStyle = '#78350f';
  ctx.fillRect(cx - 4, y - 5, 8, 10);
  ctx.fillRect(cx - 5, y - 4, 10, 8);
  // Oro interior
  ctx.fillStyle = '#facc15';
  ctx.fillRect(cx - 3, y - 4, 6, 8);
  ctx.fillRect(cx - 4, y - 3, 8, 6);
  // Brillo superior
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(cx - 3, y - 3, 2, 4);
  // Letra "P" pixel art
  ctx.fillStyle = '#92400e';
  ctx.fillRect(cx - 1, y - 3, 1, 6);
  ctx.fillRect(cx, y - 3, 2, 1);
  ctx.fillRect(cx + 1, y - 2, 1, 2);
  ctx.fillRect(cx, y - 1, 2, 1);
}

/** Dibuja una señal de aviso parpadeante antes de que aparezca la bomba en la hoja. */
function drawBombWarning(ctx: CanvasRenderingContext2D, cx: number, cy: number, animTime: number) {
  const pulse = Math.floor(animTime * 10) % 2;
  const bob = Math.round(Math.sin(animTime * 12) * 1.2);
  // Anillo rojo/amarillo parpadeante sobre la hoja
  drawPixelEllipse(
    ctx,
    cx,
    cy,
    PAD_RX - 3,
    PAD_RY - 3,
    pulse === 0 ? 'rgba(239, 68, 68, 0.55)' : 'rgba(253, 224, 71, 0.55)'
  );
  // Signo "!" flotante en el centro
  const y = cy - 9 + bob;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(cx - 4, y - 5, 8, 12);
  ctx.fillStyle = pulse === 0 ? '#ef4444' : '#facc15';
  ctx.fillRect(cx - 3, y - 4, 6, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 1, y - 3, 2, 5);
  ctx.fillRect(cx - 1, y + 3, 2, 2);
}

function drawBomb(ctx: CanvasRenderingContext2D, cx: number, cy: number, animTime: number) {
  const pulse = Math.floor(animTime * 8) % 2;
  const y = cy - 4;
  // Sombra
  ctx.fillStyle = 'rgba(17, 24, 39, 0.45)';
  ctx.fillRect(cx - 5, cy + 2, 10, 2);
  // Cuerpo negro de la bomba
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(cx - 4, y - 5, 8, 9);
  ctx.fillRect(cx - 5, y - 3, 10, 5);
  // Reflejo metálico
  ctx.fillStyle = '#475569';
  ctx.fillRect(cx - 3, y - 4, 2, 2);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(cx - 3, y - 4, 1, 1);
  // Aviso rojo parpadeante en el centro
  ctx.fillStyle = pulse === 0 ? '#ef4444' : '#fca5a5';
  ctx.fillRect(cx, y - 1, 2, 2);
  // Mecha
  ctx.fillStyle = '#d97706';
  ctx.fillRect(cx, y - 7, 2, 2);
  ctx.fillRect(cx + 1, y - 8, 2, 1);
  // Chispa encendida
  ctx.fillStyle = pulse === 0 ? '#fef08a' : '#f97316';
  ctx.fillRect(cx + 2, y - 10, 3, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx + 3, y - 9, 1, 1);
}

function drawSpriteAnchored(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  frame: SpriteFrame,
  x: number,
  y: number,
  flipX: boolean,
  jumpLift = 0
) {
  const px = Math.round(x * RENDER_SCALE);
  const py = Math.round(y * RENDER_SCALE);
  const liftPx = Math.round(jumpLift * RENDER_SCALE);
  const drawW = frame.w * SPRITE_SCALE;
  const drawH = frame.h * SPRITE_SCALE;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;

  // Sombra en la hoja (se encoge un poco al saltar)
  const shadowShrink = Math.min(3, Math.floor(jumpLift / 6));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(
    px - (6 - shadowShrink) * RENDER_SCALE,
    py - 2 * RENDER_SCALE,
    (12 - shadowShrink * 2) * RENDER_SCALE,
    3 * RENDER_SCALE
  );

  if (flipX) {
    ctx.translate(px, py - liftPx);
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
      py - liftPx - drawH,
      drawW,
      drawH
    );
  }

  ctx.restore();
}

export function LilypadGame({ onBackToLagoon, onEarnPesos }: LilypadGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sfxMutedRef = useRef(false);
  const rewardGrantedRef = useRef(false);

  const [phase, setPhase] = useState<GamePhase>('ready');
  const [coins, setCoins] = useState(0);
  const [loseReason, setLoseReason] = useState<LoseReason>(null);
  const [sfxMuted, setSfxMuted] = useState(false);

  const gameRef = useRef({
    phase: 'ready' as GamePhase,
    pads: [] as PadCell[],
    eeveeRow: 1,
    eeveeCol: 1,
    eeveeDir: 'down' as FacingDirection,
    lastHorizontal: 'left' as 'left' | 'right',
    jumping: false,
    jumpFromR: 1,
    jumpFromC: 1,
    jumpToR: 1,
    jumpToC: 1,
    jumpProgress: 0,
    coins: 0,
    wobbleSpawnTimer: 1.0,
    bombSpawnTimer: 2.2,
    hoverCell: null as { row: number; col: number } | null,
    particles: [] as Particle[],
    floats: [] as FloatingText[],
    cheerTimer: 0,
    animTime: 0,
    loseReason: null as LoseReason,
  });

  const playTone = useCallback(
    (
      freqStart: number,
      freqEnd: number,
      duration: number,
      type: OscillatorType = 'triangle',
      gainPeak = 0.12
    ) => {
      if (sfxMutedRef.current) return;
      try {
        const AudioCtor =
          window.AudioContext ||
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtor();
        }
        const ac = audioCtxRef.current;
        if (ac.state === 'suspended') {
          ac.resume().catch(() => {});
        }
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch {
        // Ignorar si el navegador bloquea Web Audio
      }
    },
    []
  );

  const playJumpSfx = useCallback(() => {
    playTone(260, 520, 0.11, 'triangle', 0.1);
  }, [playTone]);

  const playCoinSfx = useCallback(() => {
    playTone(660, 990, 0.12, 'square', 0.07);
    window.setTimeout(() => playTone(990, 1320, 0.14, 'square', 0.07), 70);
  }, [playTone]);

  const playSplashSfx = useCallback(() => {
    playTone(320, 90, 0.28, 'sawtooth', 0.1);
  }, [playTone]);

  const playBombSfx = useCallback(() => {
    playTone(180, 42, 0.36, 'sawtooth', 0.14);
  }, [playTone]);

  const spawnBurst = useCallback(
    (x: number, y: number, colors: string[], count: number, speed = 38) => {
      const list = gameRef.current.particles;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const spd = speed * (0.5 + Math.random() * 0.8);
        const maxLife = 0.3 + Math.random() * 0.25;
        list.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 12,
          size: i % 2 === 0 ? 3 : 2,
          life: maxLife,
          maxLife,
          color: colors[i % colors.length],
        });
      }
    },
    []
  );

  const ensureCoins = useCallback(() => {
    const g = gameRef.current;
    const activeCoins = g.pads.filter((p) => p.hasCoin).length;
    const needed = 3 - activeCoins;
    if (needed <= 0) return;

    const candidates = g.pads.filter(
      (p) =>
        p.status === 'intact' &&
        !p.hasCoin &&
        !p.hasBomb &&
        p.bombWarningTimer <= 0 &&
        !(p.row === g.eeveeRow && p.col === g.eeveeCol)
    );

    for (let i = 0; i < needed && candidates.length > 0; i++) {
      const idx = Math.floor(Math.random() * candidates.length);
      candidates[idx].hasCoin = true;
      candidates.splice(idx, 1);
    }
  }, []);

  const resetBoard = useCallback(
    (startImmediately: boolean) => {
      rewardGrantedRef.current = false;
      const pads: PadCell[] = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          pads.push({
            row: r,
            col: c,
            status: 'intact',
            timer: 0,
            maxTimer: 1,
            hasCoin: false,
            hasBomb: false,
            bombWarningTimer: 0,
            bombTimer: 0,
            respawnPop: 0,
          });
        }
      }

      const g = gameRef.current;
      g.phase = startImmediately ? 'playing' : 'ready';
      g.pads = pads;
      g.eeveeRow = 1;
      g.eeveeCol = 1;
      g.eeveeDir = 'down';
      g.lastHorizontal = 'left';
      g.jumping = false;
      g.jumpFromR = 1;
      g.jumpFromC = 1;
      g.jumpToR = 1;
      g.jumpToC = 1;
      g.jumpProgress = 0;
      g.coins = 0;
      g.wobbleSpawnTimer = 1.1;
      g.bombSpawnTimer = 3.2;
      g.particles = [];
      g.floats = [];
      g.cheerTimer = 0;
      g.loseReason = null;

      ensureCoins();

      setCoins(0);
      setLoseReason(null);
      setPhase(g.phase);
    },
    [ensureCoins]
  );

  const triggerGameOver = useCallback(
    (reason: 'water' | 'bomb', fxX: number, fxY: number) => {
      const g = gameRef.current;
      if (g.phase === 'gameover') return;
      g.phase = 'gameover';
      g.jumping = false;
      g.loseReason = reason;

      if (reason === 'bomb') {
        playBombSfx();
        spawnBurst(fxX, fxY - 4, ['#ef4444', '#f97316', '#fde047', '#1e293b'], 22, 54);
      } else {
        playSplashSfx();
        spawnBurst(fxX, fxY, ['#e0f2fe', '#7dd3fc', '#38bdf8', '#ffffff'], 18, 44);
      }

      if (!rewardGrantedRef.current && g.coins > 0) {
        rewardGrantedRef.current = true;
        onEarnPesos?.(g.coins * REWARD_MULTIPLIER);
      }

      setLoseReason(reason);
      setPhase('gameover');
    },
    [onEarnPesos, playBombSfx, playSplashSfx, spawnBurst]
  );

  const attemptJumpTo = useCallback(
    (targetR: number, targetC: number) => {
      const g = gameRef.current;
      if (g.phase === 'gameover' || g.jumping) return;
      if (!isReachableCell(g.eeveeRow, g.eeveeCol, targetR, targetC)) return;

      if (g.phase === 'ready') {
        g.phase = 'playing';
        setPhase('playing');
      }

      const dx = targetC - g.eeveeCol;
      const dy = targetR - g.eeveeRow;
      g.eeveeDir = vectorToDirection(dx, dy);
      if (dx < 0) g.lastHorizontal = 'left';
      else if (dx > 0) g.lastHorizontal = 'right';

      g.jumping = true;
      g.jumpFromR = g.eeveeRow;
      g.jumpFromC = g.eeveeCol;
      g.jumpToR = targetR;
      g.jumpToC = targetC;
      g.jumpProgress = 0;
      playJumpSfx();
    },
    [playJumpSfx]
  );

  useEffect(() => {
    resetBoard(false);
  }, [resetBoard]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgCanvas = createLilypadArenaBg();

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

    function onKeyDown(e: KeyboardEvent) {
      const g = gameRef.current;
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      if (g.phase === 'gameover') {
        if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
          resetBoard(true);
        }
        return;
      }

      const step = e.shiftKey ? 2 : 1;
      let dr = 0;
      let dc = 0;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') dr = -step;
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') dr = step;
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') dc = -step;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') dc = step;

      if (dr !== 0 || dc !== 0) {
        const nextR = Math.max(0, Math.min(GRID_ROWS - 1, g.eeveeRow + dr));
        const nextC = Math.max(0, Math.min(GRID_COLS - 1, g.eeveeCol + dc));
        attemptJumpTo(nextR, nextC);
      }
    }

    window.addEventListener('keydown', onKeyDown, { passive: false });

    let rafId = 0;
    let prevTime = performance.now();

    function frame(now: number) {
      const dt = Math.min(0.05, Math.max(0, (now - prevTime) / 1000));
      prevTime = now;

      const g = gameRef.current;
      g.animTime += dt;
      if (g.cheerTimer > 0) g.cheerTimer = Math.max(0, g.cheerTimer - dt);

      // 1. Actualizar salto de Eevee
      if (g.jumping) {
        g.jumpProgress += dt / JUMP_DURATION;
        if (g.jumpProgress >= 1) {
          g.jumping = false;
          g.jumpProgress = 0;
          g.eeveeRow = g.jumpToR;
          g.eeveeCol = g.jumpToC;

          const landed = g.pads[g.eeveeRow * GRID_COLS + g.eeveeCol];
          const center = getCellCenter(g.eeveeRow, g.eeveeCol);

          if (!landed || landed.status === 'missing') {
            triggerGameOver('water', center.x, center.y);
          } else if (landed.hasBomb) {
            landed.hasBomb = false;
            triggerGameOver('bomb', center.x, center.y);
          } else if (landed.hasCoin) {
            landed.hasCoin = false;
            g.coins += 1;
            g.cheerTimer = 0.65;
            setCoins(g.coins);
            playCoinSfx();
            spawnBurst(center.x, center.y - 6, ['#fde047', '#facc15', '#ffffff'], 10, 32);
            g.floats.push({
              x: center.x,
              y: center.y - 16,
              text: '+1',
              life: 0.7,
              color: '#fef08a',
            });
            ensureCoins();
          }
        }
      }

      // 2. Lógica de hojas, monedas y bombas durante 'playing'
      if (g.phase === 'playing') {
        for (const pad of g.pads) {
          if (pad.respawnPop > 0) {
            pad.respawnPop = Math.max(0, pad.respawnPop - dt * 3.5);
          }

          if (pad.status === 'wobbling') {
            pad.timer -= dt;
            if (pad.timer <= 0) {
              pad.status = 'missing';
              pad.timer = 2.7 + Math.random() * 0.9;
              pad.maxTimer = pad.timer;
              pad.hasCoin = false;
              pad.hasBomb = false;
              pad.bombWarningTimer = 0;

              const c = getCellCenter(pad.row, pad.col);
              spawnBurst(c.x, c.y, ['#7dd3fc', '#bae6fd', '#38bdf8'], 8, 22);

              // Si Eevee estaba parado sobre esta hoja al hundirse -> pierde
              if (!g.jumping && g.eeveeRow === pad.row && g.eeveeCol === pad.col) {
                triggerGameOver('water', c.x, c.y);
              }
            }
          } else if (pad.status === 'missing') {
            pad.timer -= dt;
            if (pad.timer <= 0) {
              pad.status = 'intact';
              pad.timer = 0;
              pad.respawnPop = 1;
            }
          }

          if (pad.bombWarningTimer > 0) {
            pad.bombWarningTimer -= dt;
            if (pad.bombWarningTimer <= 0) {
              pad.bombWarningTimer = 0;
              if (
                pad.status === 'intact' &&
                !pad.hasCoin &&
                !(pad.row === g.eeveeRow && pad.col === g.eeveeCol) &&
                !(g.jumping && pad.row === g.jumpToR && pad.col === g.jumpToC)
              ) {
                pad.hasBomb = true;
                pad.bombTimer = 2.2 + Math.random() * 1.0;
                const c = getCellCenter(pad.row, pad.col);
                spawnBurst(c.x, c.y - 4, ['#fde047', '#f97316', '#ef4444'], 6, 22);
              }
            }
          }

          if (pad.hasBomb) {
            pad.bombTimer -= dt;
            if (pad.bombTimer <= 0) {
              pad.hasBomb = false;
              const c = getCellCenter(pad.row, pad.col);
              spawnBurst(c.x, c.y - 4, ['#cbd5e1', '#94a3b8', '#f97316', '#fde047'], 8, 28);
            }
          }
        }

        // Mantener monedas activas
        ensureCoins();

        // Activar nuevas hojas temblando progresivamente
        g.wobbleSpawnTimer -= dt;
        if (g.wobbleSpawnTimer <= 0 && g.phase === 'playing') {
          const intactPads = g.pads.filter((p) => p.status === 'intact');
          if (intactPads.length > MIN_INTACT_PADS) {
            // Ligera preferencia para incluir también hojas cercanas a Eevee para mantener dinamismo
            const pool = intactPads.filter((p) => !p.hasBomb);
            if (pool.length > 0) {
              const chosen = pool[Math.floor(Math.random() * pool.length)];
              chosen.status = 'wobbling';
              chosen.timer = Math.max(1.15, 1.5 - g.coins * 0.015);
              chosen.maxTimer = chosen.timer;
            }
          }
          g.wobbleSpawnTimer = Math.max(0.5, 0.95 - g.coins * 0.02);
        }

        // Aparecer aviso previo de bombas periódicamente sobre hojas sanas disponibles
        g.bombSpawnTimer -= dt;
        if (g.bombSpawnTimer <= 0 && g.phase === 'playing') {
          const maxBombs = g.coins >= 12 ? 3 : g.coins >= 4 ? 2 : 1;
          const activeBombs = g.pads.filter((p) => p.hasBomb || p.bombWarningTimer > 0).length;
          if (activeBombs < maxBombs) {
            const safeCandidates = g.pads.filter(
              (p) =>
                p.status === 'intact' &&
                !p.hasBomb &&
                p.bombWarningTimer <= 0 &&
                !p.hasCoin &&
                !(p.row === g.eeveeRow && p.col === g.eeveeCol) &&
                !(g.jumping && p.row === g.jumpToR && p.col === g.jumpToC)
            );
            if (safeCandidates.length > 0) {
              const chosen = safeCandidates[Math.floor(Math.random() * safeCandidates.length)];
              chosen.bombWarningTimer = BOMB_WARNING_DURATION;
            }
          }
          g.bombSpawnTimer = Math.max(2.4, 3.8 - g.coins * 0.05);
        }
      }

      // 3. Actualizar partículas y textos flotantes
      if (g.particles.length > 0) {
        const alive: Particle[] = [];
        for (const p of g.particles) {
          p.life -= dt;
          if (p.life > 0) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 60 * dt;
            alive.push(p);
          }
        }
        g.particles = alive;
      }

      if (g.floats.length > 0) {
        const aliveF: FloatingText[] = [];
        for (const f of g.floats) {
          f.life -= dt;
          if (f.life > 0) {
            f.y -= 18 * dt;
            aliveF.push(f);
          }
        }
        g.floats = aliveF;
      }

      // 4. Renderizado
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, LOGIC_WIDTH * RENDER_SCALE, LOGIC_HEIGHT * RENDER_SCALE);
      ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);

      // Fondo
      ctx.drawImage(bgCanvas, 0, 0);

      // Ondas suaves en el agua
      const waveShift = Math.floor(g.animTime * 2) % 2;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      for (const [wx, wy] of [
        [72, 68],
        [278, 68],
        [72, 152],
        [278, 152],
        [176, 24],
        [176, 198],
      ]) {
        ctx.fillRect(wx + waveShift * 2, wy, 7, 1);
      }

      // Dibujar los 16 nenúfares de la cuadrícula 4x4
      const pulseGlow = Math.sin(g.animTime * 5) * 0.15 + 0.85;
      for (const pad of g.pads) {
        const center = getCellCenter(pad.row, pad.col);
        const reachable =
          g.phase !== 'gameover' &&
          !g.jumping &&
          isReachableCell(g.eeveeRow, g.eeveeCol, pad.row, pad.col);
        const hovered =
          reachable && g.hoverCell?.row === pad.row && g.hoverCell?.col === pad.col;

        if (pad.status === 'missing') {
          // Agua vacía con burbujitas suaves
          const bPhase = Math.floor(g.animTime * 3 + pad.row + pad.col) % 2;
          ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
          ctx.fillRect(center.x - 5 + bPhase, center.y - 2, 3, 2);
          ctx.fillRect(center.x + 3 - bPhase, center.y + 2, 2, 2);
          if (hovered) {
            drawPixelEllipse(ctx, center.x, center.y, PAD_RX, PAD_RY, 'rgba(239, 68, 68, 0.25)');
          }
          continue;
        }

        const wobbleShake =
          pad.status === 'wobbling' ? Math.round(Math.sin(g.animTime * 36) * 2) : 0;
        const popShrink = pad.respawnPop > 0 ? Math.round(pad.respawnPop * 5) : 0;
        const rx = Math.max(8, PAD_RX - popShrink);
        const ry = Math.max(6, PAD_RY - popShrink);
        const cx = center.x + wobbleShake;
        const cy = center.y;

        // Halo de casilla alcanzable (súper claro en PC y móvil)
        if (reachable) {
          if (hovered) {
            drawPixelEllipse(ctx, cx, cy, rx + 3, ry + 3, 'rgba(253, 224, 71, 0.85)');
          } else {
            ctx.globalAlpha = 0.55 * pulseGlow;
            drawPixelEllipse(ctx, cx, cy, rx + 2, ry + 2, '#bae6fd');
            ctx.globalAlpha = 1;
          }
        }

        // Sombra en el agua
        drawPixelEllipse(ctx, cx + 1, cy + 2, rx, ry, 'rgba(12, 74, 110, 0.42)');

        // Colores del nenúfar (si tiembla, parpadea con aviso cálido/rojizo)
        const warnFlash =
          pad.status === 'wobbling' && Math.floor(g.animTime * 10) % 2 === 0;
        const outlineColor = warnFlash ? '#b91c1c' : '#14532d';
        const bodyColor =
          pad.status === 'wobbling' ? (warnFlash ? '#f59e0b' : '#84cc16') : '#22c55e';
        const hiColor =
          pad.status === 'wobbling' ? (warnFlash ? '#fde047' : '#bef264') : '#4ade80';

        drawPixelEllipse(ctx, cx, cy, rx, ry, outlineColor);
        drawPixelEllipse(ctx, cx, cy, rx - 1, ry - 1, bodyColor);
        drawPixelEllipse(ctx, cx - 2, cy - 2, Math.max(4, rx - 6), Math.max(3, ry - 5), hiColor);

        // Nervaduras
        ctx.fillStyle = warnFlash ? '#991b1b' : '#15803d';
        ctx.fillRect(cx - rx + 4, cy, rx * 2 - 8, 1);
        ctx.fillRect(cx, cy - ry + 4, 1, ry * 2 - 8);

        // Muesca del nenúfar
        ctx.fillStyle = '#2782bf';
        ctx.fillRect(cx + rx - 5, cy - 1, 6, 3);

        // Moneda, aviso de bomba o bomba activa sobre la hoja
        if (pad.hasCoin) {
          drawCoin(ctx, cx, cy, g.animTime);
        } else if (pad.hasBomb) {
          drawBomb(ctx, cx, cy, g.animTime);
        } else if (pad.bombWarningTimer > 0) {
          drawBombWarning(ctx, cx, cy, g.animTime);
        }
      }

      // Mudkips espectadores en las orillas izquierda y derecha
      if (mudkipReady) {
        const cheerLift =
          g.cheerTimer > 0 ? Math.abs(Math.sin(g.animTime * 18)) * 5 : 0;
        const leftFrame = resolveMudkipSprite({
          direction: 'right',
          isMoving: g.cheerTimer > 0,
          animTime: g.animTime,
        });
        const rightFrame = resolveMudkipSprite({
          direction: 'left',
          isMoving: g.cheerTimer > 0,
          animTime: g.animTime + 0.3,
        });
        drawSpriteAnchored(ctx, mudkipImg, leftFrame.frame, 24, 114, false, cheerLift);
        drawSpriteAnchored(
          ctx,
          mudkipImg,
          rightFrame.frame,
          LOGIC_WIDTH - 24,
          114,
          false,
          cheerLift
        );
      }

      // Dibujar a Eevee (en hoja o saltando en arco)
      if (eeveeReady && !(g.phase === 'gameover' && g.loseReason === 'water')) {
        let ex: number;
        let ey: number;
        let lift = 0;

        if (g.jumping) {
          const from = getCellCenter(g.jumpFromR, g.jumpFromC);
          const to = getCellCenter(g.jumpToR, g.jumpToC);
          const t = Math.min(1, g.jumpProgress);
          ex = from.x + (to.x - from.x) * t;
          ey = from.y + (to.y - from.y) * t;
          lift = Math.sin(t * Math.PI) * 18;
        } else {
          const cur = getCellCenter(g.eeveeRow, g.eeveeCol);
          const curPad = g.pads[g.eeveeRow * GRID_COLS + g.eeveeCol];
          const shake =
            curPad && curPad.status === 'wobbling'
              ? Math.round(Math.sin(g.animTime * 36) * 2)
              : 0;
          ex = cur.x + shake;
          ey = cur.y;
        }

        const { frame, flipX } = resolveEeveeSprite({
          direction: g.eeveeDir,
          isMoving: g.jumping,
          isCrouching: false,
          animTime: g.animTime,
          lastHorizontal: g.lastHorizontal,
        });
        drawSpriteAnchored(ctx, eeveeImg, frame, ex, ey + 3, flipX, lift);
      }

      // Partículas (splash, explosión, brillo de moneda)
      for (const p of g.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Textos flotantes (+1)
      for (const f of g.floats) {
        ctx.globalAlpha = Math.min(1, f.life * 2);
        ctx.fillStyle = '#111111';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [attemptJumpTo, ensureCoins, playCoinSfx, resetBoard, spawnBurst, triggerGameOver]);

  function pointerToGridCell(
    e: React.PointerEvent<HTMLCanvasElement>
  ): { row: number; col: number } | null {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * LOGIC_WIDTH;
    const wy = ((e.clientY - rect.top) / rect.height) * LOGIC_HEIGHT;

    let best: { row: number; col: number; dist: number } | null = null;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const center = getCellCenter(r, c);
        const dx = (wx - center.x) / (PAD_RX + 6);
        const dy = (wy - center.y) / (PAD_RY + 6);
        const d = dx * dx + dy * dy;
        if (d <= 1 && (!best || d < best.dist)) {
          best = { row: r, col: c, dist: d };
        }
      }
    }
    return best ? { row: best.row, col: best.col } : null;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    gameRef.current.hoverCell = pointerToGridCell(e);
  }

  function handlePointerLeave() {
    gameRef.current.hoverCell = null;
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const cell = pointerToGridCell(e);
    if (!cell) return;
    attemptJumpTo(cell.row, cell.col);
  }

  function handleToggleSfx() {
    const next = !sfxMuted;
    sfxMutedRef.current = next;
    setSfxMuted(next);
  }

  const totalPesos = coins * REWARD_MULTIPLIER;

  return (
    <div className="eevee-runner-shell">
      <div className="eevee-runner-hud">
        <div className="eevee-runner-scores">
          <span className="stat-pill lilypad-coin-pill">
            <PokeCoinIcon size={15} />
            <strong>Monedas: {coins}</strong>
          </span>
          <span className="stat-pill lilypad-rate-pill">
            Recompensa: <strong>×{REWARD_MULTIPLIER} pesos</strong>
          </span>
        </div>

        <div className="eevee-runner-actions">
          <button
            type="button"
            className="retro-btn btn-secondary eevee-runner-sfx-btn"
            onClick={handleToggleSfx}
            aria-label={sfxMuted ? 'Activar efectos de sonido' : 'Silenciar efectos de sonido'}
          >
            {sfxMuted ? '🔇 SFX' : '🔊 SFX'}
          </button>
          <button type="button" className="retro-btn btn-secondary" onClick={onBackToLagoon}>
            ← Volver a la laguna
          </button>
        </div>
      </div>

      <div className="eevee-canvas-stage">
        <div className="eevee-canvas-frame lagoon-canvas-frame">
          <canvas
            ref={canvasRef}
            width={LOGIC_WIDTH * RENDER_SCALE}
            height={LOGIC_HEIGHT * RENDER_SCALE}
            className="eevee-forest-canvas"
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onPointerDown={handlePointerDown}
            aria-label="Minijuego de salto en nenúfares 4x4: toca o haz clic en un nenúfar alcanzable (hasta 2 espacios) para recoger monedas y evitar bombas y agua"
          />

          {phase === 'ready' && (
            <div className="lilypad-ready-banner" aria-live="polite">
              Toca cualquier nenúfar iluminado (hasta 2 espacios) para empezar a saltar
            </div>
          )}

          {phase === 'gameover' && (
            <div className="eevee-runner-overlay" role="dialog" aria-label="Fin de la partida">
              <div className="eevee-runner-card">
                <h3 className="eevee-runner-title">
                  {loseReason === 'bomb' ? '💥 ¡Te tocó una bomba!' : '💧 ¡Eevee cayó al agua!'}
                </h3>
                <p className="eevee-runner-desc">
                  {loseReason === 'bomb'
                    ? 'Evita los nenúfares con bombas encendidas.'
                    : 'Salta antes de que el nenúfar se hunda en la laguna.'}
                </p>

                <div className="lilypad-reward-box">
                  <div>
                    Monedas recogidas: <strong>{coins}</strong>
                  </div>
                  <div className="lilypad-reward-total">
                    <PokeCoinIcon size={16} />
                    <span>
                      Recompensa: <strong>{coins} × {REWARD_MULTIPLIER} = {totalPesos} pesos</strong>
                    </span>
                  </div>
                </div>

                <div className="eevee-runner-card-buttons">
                  <button
                    type="button"
                    className="retro-btn btn-primary"
                    onClick={() => resetBoard(true)}
                  >
                    Reintentar
                  </button>
                  <button
                    type="button"
                    className="retro-btn btn-secondary"
                    onClick={onBackToLagoon}
                  >
                    Volver a la laguna
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="eevee-forest-footer">
        <div className="eevee-controls-hint">
          <span>
            <strong>Clic / toque</strong> en un nenúfar iluminado para saltar hasta{' '}
            <strong>2 espacios</strong>
          </span>
          <span>
            <kbd>WASD</kbd> / <strong>Flechas</strong> (1 espacio) · <kbd>Shift</kbd> + dirección
            (2 espacios)
          </span>
        </div>
      </div>
    </div>
  );
}
