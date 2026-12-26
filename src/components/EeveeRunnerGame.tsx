import { useCallback, useEffect, useRef, useState } from 'react';
import { EEVEE_FRAMES, type SpriteFrame } from './eevee/eeveeSprites';
import { PokeCoinIcon } from './PokeCoinIcon';

interface EeveeRunnerGameProps {
  onBackToForest: () => void;
  onEarnPesos?: (amount: number) => void;
}

type RunnerPhase = 'ready' | 'playing' | 'gameover';
type ObstacleKind = 'rock-small' | 'rock-wide' | 'bush' | 'bush-wide';

interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  w: number;
  h: number;
  passed: boolean;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  speedFactor: number;
}

const LOGIC_WIDTH = 360;
const LOGIC_HEIGHT = 170;
const RENDER_SCALE = 3; // 1080 x 510 píxeles nítidos
const GROUND_Y = 136;

// Misma proporción de píxel de sprite que en el claro del bosque (4x4 px por píxel de sprite)
const EEVEE_DRAW_SCALE = 4 / 3;
const EEVEE_X = 46;

const BASE_SPEED = 148;
const MAX_SPEED = 310;
const GRAVITY = 900;
const JUMP_VELOCITY = -278;
const JUMP_BUFFER_MS = 90;
const RESTART_LOCK_MS = 320;
const BEST_SCORE_KEY = 'eevee-runner-best';

function readBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Ignorar errores de almacenamiento (modo privado o cuota)
  }
}

/** Crea un lienzo pequeño offscreen para sprites pixel art de obstáculos. */
/** Dibuja un obstáculo pixel art directamente en el canvas principal (evita canvas offscreen). */
function drawRunnerObstacle(
  ctx: CanvasRenderingContext2D,
  kind: ObstacleKind,
  ox: number,
  oy: number
) {
  if (kind === 'rock-small') {
    // 1. Roca baja compacta (18x14)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 3, oy + 4, 12, 9);
    ctx.fillRect(ox + 1, oy + 7, 16, 6);
    ctx.fillRect(ox + 5, oy + 2, 8, 3);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + 4, oy + 4, 10, 7);
    ctx.fillRect(ox + 2, oy + 8, 14, 4);
    ctx.fillRect(ox + 6, oy + 3, 6, 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + 6, oy + 3, 5, 2);
    ctx.fillRect(ox + 4, oy + 5, 4, 3);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ox + 6, oy + 4, 3, 1);
    ctx.fillStyle = '#475569';
    ctx.fillRect(ox + 9, oy + 8, 6, 4);
    ctx.fillRect(ox + 2, oy + 11, 14, 2);
  } else if (kind === 'rock-wide') {
    // 2. Roca doble / más ancha (28x15)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(ox + 2, oy + 6, 13, 8);
    ctx.fillRect(ox + 1, oy + 9, 15, 5);
    ctx.fillRect(ox + 4, oy + 4, 8, 3);
    ctx.fillRect(ox + 14, oy + 4, 12, 10);
    ctx.fillRect(ox + 16, oy + 2, 8, 3);
    ctx.fillRect(ox + 13, oy + 8, 14, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(ox + 3, oy + 6, 10, 6);
    ctx.fillRect(ox + 5, oy + 5, 6, 2);
    ctx.fillRect(ox + 15, oy + 4, 10, 8);
    ctx.fillRect(ox + 17, oy + 3, 6, 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ox + 5, oy + 5, 4, 2);
    ctx.fillRect(ox + 17, oy + 3, 4, 2);
    ctx.fillRect(ox + 15, oy + 5, 3, 3);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(ox + 17, oy + 4, 3, 1);
    ctx.fillStyle = '#475569';
    ctx.fillRect(ox + 3, oy + 11, 22, 3);
  } else if (kind === 'bush') {
    // 3. Arbusto frondoso (22x19)
    ctx.fillStyle = '#14532d';
    ctx.fillRect(ox + 3, oy + 6, 16, 12);
    ctx.fillRect(ox + 1, oy + 9, 20, 9);
    ctx.fillRect(ox + 6, oy + 3, 10, 5);
    ctx.fillStyle = '#166534';
    ctx.fillRect(ox + 2, oy + 9, 18, 8);
    ctx.fillRect(ox + 4, oy + 6, 14, 10);
    ctx.fillRect(ox + 7, oy + 4, 8, 4);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ox + 5, oy + 6, 11, 6);
    ctx.fillRect(ox + 3, oy + 10, 6, 4);
    ctx.fillRect(ox + 8, oy + 4, 6, 3);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(ox + 8, oy + 5, 4, 2);
    ctx.fillRect(ox + 5, oy + 7, 3, 2);
    ctx.fillRect(ox + 12, oy + 8, 3, 2);
    // Bayas rojas pixeladas para dar contraste sobre el verde
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(ox + 6, oy + 11, 2, 2);
    ctx.fillRect(ox + 13, oy + 7, 2, 2);
    ctx.fillRect(ox + 15, oy + 12, 2, 2);
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(ox + 6, oy + 11, 1, 1);
    ctx.fillRect(ox + 13, oy + 7, 1, 1);
  } else {
    // 4. Arbusto ancho doble (30x20)
    ctx.fillStyle = '#14532d';
    ctx.fillRect(ox + 2, oy + 8, 26, 11);
    ctx.fillRect(ox + 1, oy + 11, 28, 8);
    ctx.fillRect(ox + 5, oy + 5, 9, 5);
    ctx.fillRect(ox + 16, oy + 4, 9, 6);
    ctx.fillStyle = '#166534';
    ctx.fillRect(ox + 2, oy + 10, 26, 8);
    ctx.fillRect(ox + 4, oy + 7, 22, 9);
    ctx.fillRect(ox + 6, oy + 5, 7, 4);
    ctx.fillRect(ox + 17, oy + 4, 7, 5);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(ox + 5, oy + 7, 8, 6);
    ctx.fillRect(ox + 16, oy + 6, 9, 7);
    ctx.fillRect(ox + 11, oy + 9, 6, 5);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(ox + 7, oy + 6, 4, 2);
    ctx.fillRect(ox + 18, oy + 5, 4, 2);
    ctx.fillRect(ox + 13, oy + 10, 3, 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(ox + 7, oy + 11, 2, 2);
    ctx.fillRect(ox + 14, oy + 13, 2, 2);
    ctx.fillRect(ox + 21, oy + 9, 2, 2);
    ctx.fillRect(ox + 23, oy + 13, 2, 2);
  }
}

const OBSTACLE_SIZES: Record<ObstacleKind, { w: number; h: number }> = {
  'rock-small': { w: 18, h: 14 },
  'rock-wide': { w: 28, h: 15 },
  bush: { w: 22, h: 19 },
  'bush-wide': { w: 30, h: 20 },
};

/** Dibuja una nube pixelada en el cielo. */
function drawPixelCloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(rx, ry + 5, w, 4);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(rx + 2, ry + 3, w - 4, 5);
  ctx.fillRect(rx + Math.floor(w * 0.25), ry, Math.floor(w * 0.45), 4);
}

/** Reproduce un efecto de sonido corto usando Web Audio API sin archivos externos. */
function playRetroTone(
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  soundMuted: boolean,
  kind: 'jump' | 'milestone' | 'hit'
) {
  if (soundMuted || typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    if (kind === 'jump') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === 'milestone') {
      const notes = [587.33, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.075;
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.055, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.11);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.22);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    }
  } catch {
    // Ignorar si el navegador bloquea el audio
  }
}

export function EeveeRunnerGame({ onBackToForest, onEarnPesos }: EeveeRunnerGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rewardGrantedRef = useRef(false);

  const [phase, setPhase] = useState<RunnerPhase>('ready');
  const [scoreUi, setScoreUi] = useState(0);
  const [bestScoreUi, setBestScoreUi] = useState<number>(() => readBestScore());
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [milestoneFlash, setMilestoneFlash] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [lastEarnedPesos, setLastEarnedPesos] = useState(0);

  const onEarnPesosRef = useRef(onEarnPesos);
  onEarnPesosRef.current = onEarnPesos;

  const sfxMutedRef = useRef(sfxMuted);
  sfxMutedRef.current = sfxMuted;

  const gameRef = useRef({
    phase: 'ready' as RunnerPhase,
    eeveeY: GROUND_Y,
    vy: 0,
    speed: BASE_SPEED,
    distance: 0,
    score: 0,
    bestScore: readBestScore(),
    lastMilestone: 0,
    animTime: 0,
    jumpBufferUntil: 0,
    gameOverAt: 0,
    nextObstacleId: 1,
    nextSpawnDist: 170,
    obstacles: [] as Obstacle[],
    clouds: [
      { x: 42, y: 24, w: 26, speedFactor: 0.16 },
      { x: 158, y: 36, w: 32, speedFactor: 0.13 },
      { x: 286, y: 20, w: 22, speedFactor: 0.19 },
    ] as Cloud[],
  });

  const resetRun = useCallback((startImmediately: boolean) => {
    const g = gameRef.current;
    rewardGrantedRef.current = false;
    g.phase = startImmediately ? 'playing' : 'ready';
    g.eeveeY = GROUND_Y;
    g.vy = 0;
    g.speed = BASE_SPEED;
    g.distance = 0;
    g.score = 0;
    g.lastMilestone = 0;
    g.jumpBufferUntil = 0;
    g.obstacles = [];
    g.nextSpawnDist = 155;

    setPhase(g.phase);
    setScoreUi(0);
    setIsNewRecord(false);
    setMilestoneFlash(false);
    setLastEarnedPesos(0);
  }, []);

  const triggerJumpOrStart = useCallback(() => {
    const g = gameRef.current;
    const now = performance.now();

    if (g.phase === 'gameover') {
      if (now - g.gameOverAt >= RESTART_LOCK_MS) {
        resetRun(true);
        // Saltar de inmediato al reiniciar con clic o Espacio
        g.vy = JUMP_VELOCITY;
        playRetroTone(audioCtxRef, sfxMutedRef.current, 'jump');
      }
      return;
    }

    if (g.phase === 'ready') {
      g.phase = 'playing';
      setPhase('playing');
    }

    const onGround = g.eeveeY >= GROUND_Y - 0.5;
    if (onGround) {
      g.eeveeY = GROUND_Y;
      g.vy = JUMP_VELOCITY;
      g.jumpBufferUntil = 0;
      playRetroTone(audioCtxRef, sfxMutedRef.current, 'jump');
    } else {
      g.jumpBufferUntil = now + JUMP_BUFFER_MS;
    }
  }, [resetRun]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const eeveeImg = new Image();
    eeveeImg.src = '/eevee-sheet.png';
    let eeveeReady = false;
    eeveeImg.onload = () => {
      eeveeReady = true;
    };

    function spawnObstacle(speed: number, score: number): Obstacle {
      const g = gameRef.current;
      const roll = Math.random();
      let kind: ObstacleKind;
      if (score >= 80 && roll > 0.76) {
        kind = 'bush-wide';
      } else if (roll > 0.5) {
        kind = 'bush';
      } else if (score >= 40 && roll > 0.28) {
        kind = 'rock-wide';
      } else {
        kind = 'rock-small';
      }

      const size = OBSTACLE_SIZES[kind];
      // Separación creciente con la velocidad para que siempre sea justo saltar
      const minGap = Math.max(108, speed * 0.72);
      const extraGap = Math.random() * 88;
      g.nextSpawnDist = minGap + extraGap;

      return {
        id: g.nextObstacleId++,
        kind,
        x: LOGIC_WIDTH + 16,
        w: size.w,
        h: size.h,
        passed: false,
      };
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLButtonElement) {
        return;
      }

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) {
          triggerJumpOrStart();
        }
        return;
      }

      if (e.code === 'Enter' && !e.repeat) {
        const g = gameRef.current;
        if (g.phase === 'gameover' && performance.now() - g.gameOverAt >= RESTART_LOCK_MS) {
          e.preventDefault();
          resetRun(true);
        } else if (g.phase === 'ready') {
          e.preventDefault();
          triggerJumpOrStart();
        }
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

      // Nubes suaves incluso en espera
      const cloudBaseSpeed = g.phase === 'gameover' ? 0 : g.phase === 'ready' ? 42 : g.speed;
      for (const cloud of g.clouds) {
        cloud.x -= cloudBaseSpeed * cloud.speedFactor * dt;
        if (cloud.x + cloud.w < -12) {
          cloud.x = LOGIC_WIDTH + 12 + Math.random() * 30;
          cloud.y = 14 + Math.floor(Math.random() * 32);
        }
      }

      if (g.phase === 'playing') {
        // Velocidad progresiva pero justa
        g.speed = Math.min(MAX_SPEED, BASE_SPEED + g.score * 0.22);
        const moveDx = g.speed * dt;
        g.distance += moveDx;

        // Puntuación continua (~12 pts/s al inicio)
        const nextScore = Math.floor(g.distance * 0.085);
        if (nextScore !== g.score) {
          g.score = nextScore;
          setScoreUi(nextScore);

          const milestone = Math.floor(nextScore / 100);
          if (milestone > 0 && milestone > g.lastMilestone) {
            g.lastMilestone = milestone;
            playRetroTone(audioCtxRef, sfxMutedRef.current, 'milestone');
            setMilestoneFlash(true);
            window.setTimeout(() => setMilestoneFlash(false), 550);
          }
        }

        // Física vertical de Eevee
        g.vy += GRAVITY * dt;
        g.eeveeY += g.vy * dt;

        if (g.eeveeY >= GROUND_Y) {
          g.eeveeY = GROUND_Y;
          g.vy = 0;

          if (g.jumpBufferUntil > now) {
            g.jumpBufferUntil = 0;
            g.vy = JUMP_VELOCITY;
            playRetroTone(audioCtxRef, sfxMutedRef.current, 'jump');
          }
        }

        // Generación y desplazamiento de obstáculos
        g.nextSpawnDist -= moveDx;
        if (g.nextSpawnDist <= 0) {
          g.obstacles.push(spawnObstacle(g.speed, g.score));
        }

        const aliveObstacles: Obstacle[] = [];
        for (const obs of g.obstacles) {
          obs.x -= moveDx;
          if (obs.x + obs.w > -20) {
            aliveObstacles.push(obs);
          }
        }
        g.obstacles = aliveObstacles;

        // Comprobar colisión con hitbox generoso
        const eeveeSampleFrame = EEVEE_FRAMES.walk.left[0];
        const eeveeDrawW = eeveeSampleFrame.w * EEVEE_DRAW_SCALE;
        const eeveeDrawH = eeveeSampleFrame.h * EEVEE_DRAW_SCALE;

        const eeveeBox = {
          left: EEVEE_X - eeveeDrawW * 0.3,
          right: EEVEE_X + eeveeDrawW * 0.3,
          top: g.eeveeY - eeveeDrawH * 0.72,
          bottom: g.eeveeY - 2,
        };

        for (const obs of g.obstacles) {
          const obsBox = {
            left: obs.x + 4,
            right: obs.x + obs.w - 4,
            top: GROUND_Y - obs.h + 4,
            bottom: GROUND_Y,
          };

          const hit =
            eeveeBox.right > obsBox.left &&
            eeveeBox.left < obsBox.right &&
            eeveeBox.bottom > obsBox.top &&
            eeveeBox.top < obsBox.bottom;

          if (hit) {
            g.phase = 'gameover';
            g.gameOverAt = now;
            playRetroTone(audioCtxRef, sfxMutedRef.current, 'hit');
            if (g.score > g.bestScore) {
              g.bestScore = g.score;
              saveBestScore(g.score);
              setBestScoreUi(g.score);
              setIsNewRecord(true);
            }
            if (!rewardGrantedRef.current) {
              rewardGrantedRef.current = true;
              const earned = Math.floor(g.score / 6);
              setLastEarnedPesos(earned);
              if (earned > 0) {
                onEarnPesosRef.current?.(earned);
              }
            }
            setPhase('gameover');
            break;
          }
        }
      }

      // ===== Renderizado pixel art =====
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;

      // Cielo azul diurno por bandas pixeladas
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(0, 0, LOGIC_WIDTH * RENDER_SCALE, 46 * RENDER_SCALE);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(0, 46 * RENDER_SCALE, LOGIC_WIDTH * RENDER_SCALE, 46 * RENDER_SCALE);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(0, 92 * RENDER_SCALE, LOGIC_WIDTH * RENDER_SCALE, 44 * RENDER_SCALE);

      ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);

      // Sol pixelado
      ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.fillRect(306, 14, 22, 22);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(309, 17, 16, 16);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(312, 20, 10, 10);

      // Nubes
      for (const cloud of g.clouds) {
        drawPixelCloud(ctx, cloud.x, cloud.y, cloud.w);
      }

      // Capa lejana de arbolitos y colinas (parallax 0.25x)
      const farOffset = Math.floor(g.distance * 0.25) % 72;
      for (let rx = -farOffset - 72; rx < LOGIC_WIDTH + 72; rx += 72) {
        ctx.fillStyle = '#86c596';
        ctx.fillRect(rx, GROUND_Y - 16, 44, 16);
        ctx.fillRect(rx + 8, GROUND_Y - 22, 28, 6);
        ctx.fillRect(rx + 42, GROUND_Y - 12, 30, 12);
        ctx.fillStyle = '#6bb07e';
        ctx.fillRect(rx + 50, GROUND_Y - 26, 10, 14);
        ctx.fillRect(rx + 52, GROUND_Y - 31, 6, 5);
      }

      // Capa media de siluetas de árboles del claro (parallax 0.45x)
      const midOffset = Math.floor(g.distance * 0.45) % 88;
      for (let mx = -midOffset - 88; mx < LOGIC_WIDTH + 88; mx += 88) {
        // Pino lejano
        ctx.fillStyle = '#4e9158';
        ctx.fillRect(mx + 12, GROUND_Y - 22, 16, 22);
        ctx.fillRect(mx + 15, GROUND_Y - 29, 10, 7);
        ctx.fillRect(mx + 18, GROUND_Y - 34, 4, 5);
        // Roble lejano
        ctx.fillStyle = '#5ba464';
        ctx.fillRect(mx + 50, GROUND_Y - 20, 22, 20);
        ctx.fillRect(mx + 54, GROUND_Y - 25, 14, 5);
      }

      // Suelo: borde de hierba y sendero de tierra en scroll continuo
      ctx.fillStyle = '#4ca64c';
      ctx.fillRect(0, GROUND_Y, LOGIC_WIDTH, 6);
      ctx.fillStyle = '#74d262';
      ctx.fillRect(0, GROUND_Y, LOGIC_WIDTH, 2);

      const groundOffset = Math.floor(g.distance) % 24;
      for (let gx = -groundOffset; gx < LOGIC_WIDTH + 24; gx += 24) {
        ctx.fillStyle = '#74d262';
        ctx.fillRect(gx + 3, GROUND_Y - 1, 2, 1);
        ctx.fillRect(gx + 15, GROUND_Y - 1, 1, 1);
        ctx.fillStyle = '#3b883d';
        ctx.fillRect(gx + 9, GROUND_Y + 3, 4, 2);
      }

      ctx.fillStyle = '#c89c62';
      ctx.fillRect(0, GROUND_Y + 6, LOGIC_WIDTH, LOGIC_HEIGHT - GROUND_Y - 6);
      ctx.fillStyle = '#b48347';
      ctx.fillRect(0, GROUND_Y + 6, LOGIC_WIDTH, 2);

      const pebbleOffset = Math.floor(g.distance) % 48;
      for (let px = -pebbleOffset; px < LOGIC_WIDTH + 48; px += 48) {
        ctx.fillStyle = '#a8763c';
        ctx.fillRect(px + 6, GROUND_Y + 12, 4, 2);
        ctx.fillRect(px + 28, GROUND_Y + 19, 5, 2);
        ctx.fillStyle = '#dfb57d';
        ctx.fillRect(px + 18, GROUND_Y + 15, 3, 1);
        ctx.fillRect(px + 38, GROUND_Y + 24, 2, 2);
      }

      // Obstáculos (rocas y arbustos dibujados directo para compatibilidad total con Brave/móvil)
      for (const obs of g.obstacles) {
        drawRunnerObstacle(ctx, obs.kind, Math.round(obs.x), GROUND_Y - obs.h);
      }

      // Sombra de Eevee (se encoge al saltar)
      const jumpHeight = Math.max(0, GROUND_Y - g.eeveeY);
      const shadowHalf = Math.max(4, Math.round(9 - jumpHeight * 0.1));
      ctx.fillStyle = 'rgba(20, 40, 20, 0.32)';
      ctx.fillRect(EEVEE_X - shadowHalf, GROUND_Y + 1, shadowHalf * 2, 2);

      // Sprite de Eevee corriendo hacia la derecha (flipX = true sobre walk.left)
      if (eeveeReady) {
        const runFps = 8 + ((g.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 5;
        let frameData: SpriteFrame;
        if (g.phase === 'ready') {
          frameData = EEVEE_FRAMES.walk.left[0];
        } else if (g.eeveeY < GROUND_Y - 1 || g.phase === 'gameover') {
          frameData = EEVEE_FRAMES.walk.left[0];
        } else {
          const idx = Math.floor(g.animTime * runFps) % EEVEE_FRAMES.walk.left.length;
          frameData = EEVEE_FRAMES.walk.left[idx];
        }

        const px = Math.round(EEVEE_X * RENDER_SCALE);
        const py = Math.round(g.eeveeY * RENDER_SCALE);
        const drawW = Math.round(frameData.w * 4);
        const drawH = Math.round(frameData.h * 4);

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.translate(px, py);
        ctx.scale(-1, 1);
        ctx.drawImage(
          eeveeImg,
          frameData.x,
          frameData.y,
          frameData.w,
          frameData.h,
          Math.round(-drawW / 2),
          -drawH,
          drawW,
          drawH
        );
        ctx.restore();
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [resetRun, triggerJumpOrStart]);

  return (
    <div className="eevee-runner-shell">
      <div className="eevee-runner-hud">
        <div className="eevee-runner-scores">
          <span className={`stat-pill eevee-runner-score ${milestoneFlash ? 'is-milestone' : ''}`}>
            Puntos: <strong>{String(scoreUi).padStart(4, '0')}</strong>
          </span>
          <span className="stat-pill eevee-runner-best">
            Récord: <strong>{String(bestScoreUi).padStart(4, '0')}</strong>
          </span>
        </div>

        <div className="eevee-runner-actions">
          <button
            type="button"
            className="retro-btn btn-secondary eevee-runner-sfx-btn"
            onClick={() => setSfxMuted((prev) => !prev)}
            title={sfxMuted ? 'Activar efectos de sonido' : 'Silenciar efectos de sonido'}
            aria-label={sfxMuted ? 'Activar efectos de sonido' : 'Silenciar efectos de sonido'}
          >
            {sfxMuted ? '🔕 Efectos' : '🔔 Efectos'}
          </button>
          <button type="button" className="retro-btn btn-secondary" onClick={onBackToForest}>
            ← Volver al bosque
          </button>
        </div>
      </div>

      <div
        className="eevee-canvas-stage"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            e.preventDefault();
            triggerJumpOrStart();
          }
        }}
      >
        <div className="eevee-canvas-frame eevee-runner-frame">
        <canvas
          ref={canvasRef}
          width={LOGIC_WIDTH * RENDER_SCALE}
          height={LOGIC_HEIGHT * RENDER_SCALE}
          className="eevee-runner-canvas"
          onPointerDown={(e) => {
            e.preventDefault();
            triggerJumpOrStart();
          }}
          aria-label="Carrera de saltos de Eevee: pulsa Espacio, Flecha arriba, W o toca para saltar rocas y arbustos"
        />

        {phase === 'ready' && (
          <div className="eevee-runner-overlay eevee-runner-overlay--ready">
            <div className="eevee-runner-card">
              <p className="eevee-runner-title">¡Carrera de saltos con Eevee!</p>
              <p className="eevee-runner-desc">
                Salta rocas y arbustos por el sendero del claro.
              </p>
              <button
                type="button"
                className="retro-btn btn-primary"
                onClick={triggerJumpOrStart}
              >
                ¡Empezar a correr!
              </button>
            </div>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="eevee-runner-overlay" role="dialog" aria-label="Fin de la carrera">
            <div className="eevee-runner-card">
              <p className="eevee-runner-title">¡Ups! Eevee tropezó</p>
              {isNewRecord && <p className="eevee-runner-record-tag">★ ¡Nuevo récord! ★</p>}
              <div className="eevee-runner-summary">
                <span>
                  Puntuación: <strong>{scoreUi}</strong>
                </span>
                <span>
                  Mejor: <strong>{bestScoreUi}</strong>
                </span>
              </div>
              <div className="eevee-runner-reward">
                {lastEarnedPesos > 0 ? (
                  <span className="coin-pill">
                    <PokeCoinIcon size={16} />
                    <strong>+{lastEarnedPesos} pesos</strong>
                  </span>
                ) : (
                  <span className="eevee-runner-no-reward">
                    0 pesos (6 pts = 1 peso)
                  </span>
                )}
              </div>
              <div className="eevee-runner-card-buttons">
                <button
                  type="button"
                  className="retro-btn btn-primary"
                  onClick={() => resetRun(true)}
                >
                  Reintentar
                </button>
                <button
                  type="button"
                  className="retro-btn btn-secondary"
                  onClick={onBackToForest}
                >
                  Volver al bosque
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
            <kbd>Espacio</kbd> / <kbd>↑</kbd> / <kbd>W</kbd> o <strong>clic / toque</strong> para
            saltar
          </span>
          {phase === 'gameover' && (
            <span>
              <kbd>Espacio</kbd> o <kbd>Enter</kbd> para reintentar
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
