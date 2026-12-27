import { useCallback, useEffect, useRef, useState } from 'react';
import { EEVEE_FRAMES, type SpriteFrame } from './eevee/eeveeSprites';
import { PokeCoinIcon } from './PokeCoinIcon';

interface EeveeRunnerGameProps {
  onBackToForest: () => void;
  onEarnPesos?: (amount: number) => void;
}

type RunnerPhase = 'ready' | 'playing' | 'gameover';
type ObstacleKind = 'rock-small' | 'rock-wide' | 'bush' | 'bush-wide';
type SeasonId = 'winter' | 'spring' | 'summer' | 'autumn';
type ParticleKind = 'none' | 'petals' | 'leaves' | 'snow' | 'fireflies';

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

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  colorIdx: number;
}

interface SeasonPalette {
  id: SeasonId;
  label: string;
  noticeText: string;
  nightNoticeText: string;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  nightSkyTop: string;
  nightSkyMid: string;
  nightSkyLow: string;
  cloudShadow: string;
  cloudBody: string;
  nightCloudShadow: string;
  nightCloudBody: string;
  celestialGlow: string;
  celestialOuter: string;
  celestialInner: string;
  celestialSize: number;
  showStars: boolean;
  farHill: string;
  farTree: string;
  midPine: string;
  midOak: string;
  midOakAlt: string;
  nightFarHill?: string;
  nightFarTree?: string;
  nightMidPine?: string;
  nightMidOak?: string;
  nightMidOakAlt?: string;
  snowyCanopy: boolean;
  grassTop: string;
  grassBody: string;
  grassShade: string;
  dirtBody: string;
  dirtTop: string;
  pebbleDark: string;
  pebbleLight: string;
  nightGrassTop?: string;
  nightGrassBody?: string;
  nightGrassShade?: string;
  nightDirtBody?: string;
  nightDirtTop?: string;
  nightPebbleDark?: string;
  nightPebbleLight?: string;
  rockOutline: string;
  rockShadow: string;
  rockBody: string;
  rockLight: string;
  rockHighlight: string;
  bushOutline: string;
  bushDark: string;
  bushMid: string;
  bushLight: string;
  berryMain: string;
  berryHighlight: string;
  snowCapOnBush: boolean;
  shadowColor: string;
  flashColor: string;
  particleKind: ParticleKind;
  particleColors: readonly string[];
  nightParticleKind?: ParticleKind;
  nightParticleColors?: readonly string[];
}

const HALF_SEASON_STEP = 500;
const SEASON_POINTS_STEP = 1000;
const CYCLE_POINTS_STEP = SEASON_POINTS_STEP * 4;
const SEASON_FLASH_DURATION = 0.35;
const SEASON_NOTICE_MS = 2200;
const NEW_YEAR_NOTICE_MS = 3000;

const SEASONS: readonly SeasonPalette[] = [
  {
    id: 'winter',
    label: '❄️ Invierno',
    noticeText: '❄️ ¡Invierno!',
    nightNoticeText: '🌙 ¡Invierno · Noche!',
    skyTop: '#1e3a8a',
    skyMid: '#3b82f6',
    skyLow: '#bfdbfe',
    nightSkyTop: '#060a17',
    nightSkyMid: '#0f172a',
    nightSkyLow: '#1e293b',
    cloudShadow: '#cbd5e1',
    cloudBody: '#f8fafc',
    nightCloudShadow: '#1e293b',
    nightCloudBody: '#475569',
    celestialGlow: 'rgba(224, 242, 254, 0.42)',
    celestialOuter: '#e0f2fe',
    celestialInner: '#ffffff',
    celestialSize: 15,
    showStars: true,
    farHill: '#cbd5e1',
    farTree: '#475569',
    midPine: '#1e3a5f',
    midOak: '#334155',
    midOakAlt: '#475569',
    snowyCanopy: true,
    grassTop: '#ffffff',
    grassBody: '#bae6fd',
    grassShade: '#7dd3fc',
    dirtBody: '#475569',
    dirtTop: '#334155',
    pebbleDark: '#1e293b',
    pebbleLight: '#93c5fd',
    rockOutline: '#0f172a',
    rockShadow: '#334155',
    rockBody: '#475569',
    rockLight: '#94a3b8',
    rockHighlight: '#e0f2fe',
    bushOutline: '#091e16',
    bushDark: '#14532d',
    bushMid: '#15803d',
    bushLight: '#22c55e',
    berryMain: '#f43f5e',
    berryHighlight: '#fecdd3',
    snowCapOnBush: true,
    shadowColor: 'rgba(15, 23, 42, 0.36)',
    flashColor: '224, 242, 254',
    particleKind: 'snow',
    particleColors: ['#ffffff', '#e0f2fe'],
  },
  {
    id: 'spring',
    label: '🌸 Primavera',
    noticeText: '🌸 ¡Primavera!',
    nightNoticeText: '🌙 ¡Primavera · Noche!',
    skyTop: '#7dd3fc',
    skyMid: '#bae6fd',
    skyLow: '#e0f2fe',
    nightSkyTop: '#091428',
    nightSkyMid: '#132a4a',
    nightSkyLow: '#1d436d',
    cloudShadow: '#e0f2fe',
    cloudBody: '#ffffff',
    nightCloudShadow: '#1e3a5f',
    nightCloudBody: '#475569',
    celestialGlow: 'rgba(254, 240, 138, 0.42)',
    celestialOuter: '#fde047',
    celestialInner: '#fef9c3',
    celestialSize: 16,
    showStars: false,
    farHill: '#86c596',
    farTree: '#6bb07e',
    midPine: '#4e9158',
    midOak: '#5ba464',
    midOakAlt: '#68b670',
    snowyCanopy: false,
    grassTop: '#74d262',
    grassBody: '#4ca64c',
    grassShade: '#3b883d',
    dirtBody: '#c89c62',
    dirtTop: '#b48347',
    pebbleDark: '#a8763c',
    pebbleLight: '#dfb57d',
    rockOutline: '#1e293b',
    rockShadow: '#475569',
    rockBody: '#64748b',
    rockLight: '#94a3b8',
    rockHighlight: '#e2e8f0',
    bushOutline: '#14532d',
    bushDark: '#166534',
    bushMid: '#22c55e',
    bushLight: '#4ade80',
    berryMain: '#f472b6',
    berryHighlight: '#fbcfe8',
    snowCapOnBush: false,
    shadowColor: 'rgba(20, 40, 20, 0.32)',
    flashColor: '253, 224, 238',
    particleKind: 'petals',
    particleColors: ['#f9a8d4', '#fbcfe8', '#f472b6'],
  },
  {
    id: 'summer',
    label: '☀️ Verano',
    noticeText: '☀️ ¡Verano!',
    nightNoticeText: '🌙 ¡Verano · Noche!',
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyLow: '#bae6fd',
    nightSkyTop: '#0f0c29',
    nightSkyMid: '#1e1b4b',
    nightSkyLow: '#312e81',
    cloudShadow: '#dbeafe',
    cloudBody: '#ffffff',
    nightCloudShadow: '#312e81',
    nightCloudBody: '#4c1d95',
    celestialGlow: 'rgba(250, 204, 21, 0.62)',
    celestialOuter: '#facc15',
    celestialInner: '#fef08a',
    celestialSize: 24,
    showStars: false,
    farHill: '#34d399',
    farTree: '#059669',
    midPine: '#047857',
    midOak: '#10b981',
    midOakAlt: '#34d399',
    nightFarHill: '#064e3b',
    nightFarTree: '#022c22',
    nightMidPine: '#022c22',
    nightMidOak: '#064e3b',
    nightMidOakAlt: '#065f46',
    snowyCanopy: false,
    grassTop: '#34d399',
    grassBody: '#10b981',
    grassShade: '#059669',
    dirtBody: '#facc15',
    dirtTop: '#eab308',
    pebbleDark: '#d97706',
    pebbleLight: '#fef08a',
    nightGrassTop: '#059669',
    nightGrassBody: '#065f46',
    nightGrassShade: '#064e3b',
    nightDirtBody: '#a16207',
    nightDirtTop: '#854d0e',
    nightPebbleDark: '#713f12',
    nightPebbleLight: '#ca8a04',
    rockOutline: '#1e293b',
    rockShadow: '#475569',
    rockBody: '#64748b',
    rockLight: '#94a3b8',
    rockHighlight: '#e2e8f0',
    bushOutline: '#022c22',
    bushDark: '#065f46',
    bushMid: '#10b981',
    bushLight: '#34d399',
    berryMain: '#f97316',
    berryHighlight: '#fef08a',
    snowCapOnBush: false,
    shadowColor: 'rgba(120, 53, 15, 0.34)',
    flashColor: '254, 240, 138',
    particleKind: 'none',
    particleColors: [],
    nightParticleKind: 'fireflies',
    nightParticleColors: ['#fef08a', '#bef264'],
  },
  {
    id: 'autumn',
    label: '🍂 Otoño',
    noticeText: '🍂 ¡Otoño!',
    nightNoticeText: '🌙 ¡Otoño · Noche!',
    skyTop: '#fb923c',
    skyMid: '#fdba74',
    skyLow: '#ffedd5',
    nightSkyTop: '#0f1024',
    nightSkyMid: '#1e1b3a',
    nightSkyLow: '#312b54',
    cloudShadow: '#fed7aa',
    cloudBody: '#fff7ed',
    nightCloudShadow: '#33294a',
    nightCloudBody: '#475569',
    celestialGlow: 'rgba(249, 115, 22, 0.45)',
    celestialOuter: '#f97316',
    celestialInner: '#fdba74',
    celestialSize: 17,
    showStars: false,
    farHill: '#d97706',
    farTree: '#b45309',
    midPine: '#9a3412',
    midOak: '#c2410c',
    midOakAlt: '#dc2626',
    snowyCanopy: false,
    grassTop: '#eab308',
    grassBody: '#ca8a04',
    grassShade: '#a16207',
    dirtBody: '#b46246',
    dirtTop: '#964b32',
    pebbleDark: '#7c3923',
    pebbleLight: '#d18466',
    rockOutline: '#0f172a',
    rockShadow: '#334155',
    rockBody: '#64748b',
    rockLight: '#94a3b8',
    rockHighlight: '#e2e8f0',
    bushOutline: '#271004',
    bushDark: '#7c2d12',
    bushMid: '#d97706',
    bushLight: '#f59e0b',
    berryMain: '#dc2626',
    berryHighlight: '#fef08a',
    snowCapOnBush: false,
    shadowColor: 'rgba(40, 18, 8, 0.34)',
    flashColor: '253, 186, 116',
    particleKind: 'leaves',
    particleColors: ['#f97316', '#f59e0b', '#dc2626', '#fbbf24'],
  },
];

const WINTER_STARS: readonly { x: number; y: number }[] = [
  { x: 24, y: 10 },
  { x: 68, y: 22 },
  { x: 112, y: 8 },
  { x: 154, y: 30 },
  { x: 202, y: 14 },
  { x: 246, y: 26 },
  { x: 282, y: 9 },
  { x: 342, y: 19 },
];

// Estrellas adicionales más tenues para enriquecer el cielo nocturno
const NIGHT_EXTRA_STARS: readonly { x: number; y: number }[] = [
  { x: 46, y: 16 },
  { x: 90, y: 32 },
  { x: 134, y: 18 },
  { x: 178, y: 9 },
  { x: 224, y: 34 },
  { x: 266, y: 15 },
  { x: 300, y: 31 },
  { x: 350, y: 10 },
];

function createAmbientParticles(count: number, logicWidth: number, groundY: number): AmbientParticle[] {
  const list: AmbientParticle[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: Math.random() * logicWidth,
      y: Math.random() * groundY,
      vx: -10 - Math.random() * 18,
      vy: 14 + Math.random() * 16,
      size: i % 3 === 0 ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
      colorIdx: i,
    });
  }
  return list;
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

/** Dibuja un obstáculo pixel art directamente en el canvas principal (evita canvas offscreen). */
function drawRunnerObstacle(
  ctx: CanvasRenderingContext2D,
  kind: ObstacleKind,
  ox: number,
  oy: number,
  season: SeasonPalette
) {
  if (kind === 'rock-small') {
    // 1. Roca baja compacta (18x14)
    ctx.fillStyle = season.rockOutline;
    ctx.fillRect(ox + 3, oy + 4, 12, 9);
    ctx.fillRect(ox + 1, oy + 7, 16, 6);
    ctx.fillRect(ox + 5, oy + 2, 8, 3);
    ctx.fillStyle = season.rockBody;
    ctx.fillRect(ox + 4, oy + 4, 10, 7);
    ctx.fillRect(ox + 2, oy + 8, 14, 4);
    ctx.fillRect(ox + 6, oy + 3, 6, 2);
    ctx.fillStyle = season.rockLight;
    ctx.fillRect(ox + 6, oy + 3, 5, 2);
    ctx.fillRect(ox + 4, oy + 5, 4, 3);
    ctx.fillStyle = season.rockHighlight;
    ctx.fillRect(ox + 6, oy + 4, 3, 1);
    ctx.fillStyle = season.rockShadow;
    ctx.fillRect(ox + 9, oy + 8, 6, 4);
    ctx.fillRect(ox + 2, oy + 11, 14, 2);
  } else if (kind === 'rock-wide') {
    // 2. Roca doble / más ancha (28x15)
    ctx.fillStyle = season.rockOutline;
    ctx.fillRect(ox + 2, oy + 6, 13, 8);
    ctx.fillRect(ox + 1, oy + 9, 15, 5);
    ctx.fillRect(ox + 4, oy + 4, 8, 3);
    ctx.fillRect(ox + 14, oy + 4, 12, 10);
    ctx.fillRect(ox + 16, oy + 2, 8, 3);
    ctx.fillRect(ox + 13, oy + 8, 14, 6);
    ctx.fillStyle = season.rockBody;
    ctx.fillRect(ox + 3, oy + 6, 10, 6);
    ctx.fillRect(ox + 5, oy + 5, 6, 2);
    ctx.fillRect(ox + 15, oy + 4, 10, 8);
    ctx.fillRect(ox + 17, oy + 3, 6, 2);
    ctx.fillStyle = season.rockLight;
    ctx.fillRect(ox + 5, oy + 5, 4, 2);
    ctx.fillRect(ox + 17, oy + 3, 4, 2);
    ctx.fillRect(ox + 15, oy + 5, 3, 3);
    ctx.fillStyle = season.rockHighlight;
    ctx.fillRect(ox + 17, oy + 4, 3, 1);
    ctx.fillStyle = season.rockShadow;
    ctx.fillRect(ox + 3, oy + 11, 22, 3);
  } else if (kind === 'bush') {
    // 3. Arbusto frondoso (22x19)
    ctx.fillStyle = season.bushOutline;
    ctx.fillRect(ox + 3, oy + 6, 16, 12);
    ctx.fillRect(ox + 1, oy + 9, 20, 9);
    ctx.fillRect(ox + 6, oy + 3, 10, 5);
    ctx.fillStyle = season.bushDark;
    ctx.fillRect(ox + 2, oy + 9, 18, 8);
    ctx.fillRect(ox + 4, oy + 6, 14, 10);
    ctx.fillRect(ox + 7, oy + 4, 8, 4);
    ctx.fillStyle = season.bushMid;
    ctx.fillRect(ox + 5, oy + 6, 11, 6);
    ctx.fillRect(ox + 3, oy + 10, 6, 4);
    ctx.fillRect(ox + 8, oy + 4, 6, 3);
    ctx.fillStyle = season.bushLight;
    ctx.fillRect(ox + 8, oy + 5, 4, 2);
    ctx.fillRect(ox + 5, oy + 7, 3, 2);
    ctx.fillRect(ox + 12, oy + 8, 3, 2);
    if (season.snowCapOnBush) {
      // Capa de nieve invernal enmarcada por el contorno oscuro del arbusto
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(ox + 7, oy + 4, 8, 3);
      ctx.fillRect(ox + 4, oy + 7, 4, 2);
      ctx.fillRect(ox + 14, oy + 7, 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 7, oy + 4, 8, 2);
      ctx.fillRect(ox + 5, oy + 7, 3, 1);
      ctx.fillRect(ox + 14, oy + 7, 3, 1);
    }
    // Flores o bayas pixeladas según la estación
    ctx.fillStyle = season.berryMain;
    ctx.fillRect(ox + 6, oy + 11, 2, 2);
    ctx.fillRect(ox + 13, oy + 10, 2, 2);
    ctx.fillRect(ox + 15, oy + 13, 2, 2);
    ctx.fillStyle = season.berryHighlight;
    ctx.fillRect(ox + 6, oy + 11, 1, 1);
    ctx.fillRect(ox + 13, oy + 10, 1, 1);
    if (season.id === 'summer') {
      // Flores tropicales coral y amarillo sol en verano
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(ox + 10, oy + 8, 2, 2);
      ctx.fillRect(ox + 4, oy + 13, 2, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(ox + 10, oy + 8, 1, 1);
      ctx.fillRect(ox + 15, oy + 13, 1, 1);
    }
  } else {
    // 4. Arbusto ancho doble (30x20)
    ctx.fillStyle = season.bushOutline;
    ctx.fillRect(ox + 2, oy + 8, 26, 11);
    ctx.fillRect(ox + 1, oy + 11, 28, 8);
    ctx.fillRect(ox + 5, oy + 5, 9, 5);
    ctx.fillRect(ox + 16, oy + 4, 9, 6);
    ctx.fillStyle = season.bushDark;
    ctx.fillRect(ox + 2, oy + 10, 26, 8);
    ctx.fillRect(ox + 4, oy + 7, 22, 9);
    ctx.fillRect(ox + 6, oy + 5, 7, 4);
    ctx.fillRect(ox + 17, oy + 4, 7, 5);
    ctx.fillStyle = season.bushMid;
    ctx.fillRect(ox + 5, oy + 7, 8, 6);
    ctx.fillRect(ox + 16, oy + 6, 9, 7);
    ctx.fillRect(ox + 11, oy + 9, 6, 5);
    ctx.fillStyle = season.bushLight;
    ctx.fillRect(ox + 7, oy + 6, 4, 2);
    ctx.fillRect(ox + 18, oy + 5, 4, 2);
    ctx.fillRect(ox + 13, oy + 10, 3, 2);
    if (season.snowCapOnBush) {
      // Capa de nieve sobre ambas copas del arbusto doble
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(ox + 6, oy + 6, 7, 3);
      ctx.fillRect(ox + 17, oy + 5, 7, 3);
      ctx.fillRect(ox + 12, oy + 9, 5, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 6, oy + 6, 7, 2);
      ctx.fillRect(ox + 17, oy + 5, 7, 2);
      ctx.fillRect(ox + 12, oy + 9, 5, 1);
    }
    ctx.fillStyle = season.berryMain;
    ctx.fillRect(ox + 7, oy + 11, 2, 2);
    ctx.fillRect(ox + 14, oy + 13, 2, 2);
    ctx.fillRect(ox + 21, oy + 10, 2, 2);
    ctx.fillRect(ox + 23, oy + 13, 2, 2);
    ctx.fillStyle = season.berryHighlight;
    ctx.fillRect(ox + 7, oy + 11, 1, 1);
    ctx.fillRect(ox + 21, oy + 10, 1, 1);
    if (season.id === 'summer') {
      // Flores tropicales coral y amarillo sol en arbusto ancho de verano
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(ox + 11, oy + 9, 2, 2);
      ctx.fillRect(ox + 18, oy + 13, 2, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(ox + 11, oy + 9, 1, 1);
      ctx.fillRect(ox + 14, oy + 13, 1, 1);
      ctx.fillRect(ox + 23, oy + 13, 1, 1);
    }
  }
}

const OBSTACLE_SIZES: Record<ObstacleKind, { w: number; h: number }> = {
  'rock-small': { w: 18, h: 14 },
  'rock-wide': { w: 28, h: 15 },
  bush: { w: 22, h: 19 },
  'bush-wide': { w: 30, h: 20 },
};

/** Dibuja una nube pixelada en el cielo adaptada al ciclo día/noche y estación. */
function drawPixelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  season: SeasonPalette,
  isNight: boolean
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.fillStyle = isNight ? season.nightCloudShadow : season.cloudShadow;
  ctx.fillRect(rx, ry + 5, w, 4);
  ctx.fillStyle = isNight ? season.nightCloudBody : season.cloudBody;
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
  const seasonNoticeTimerRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<RunnerPhase>('ready');
  const [scoreUi, setScoreUi] = useState(0);
  const [bestScoreUi, setBestScoreUi] = useState<number>(() => readBestScore());
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [milestoneFlash, setMilestoneFlash] = useState(false);
  const [seasonNotice, setSeasonNotice] = useState<string | null>(null);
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
    seasonStage: 0,
    isNight: false,
    seasonFlashTimer: 0,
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
    particles: createAmbientParticles(24, LOGIC_WIDTH, GROUND_Y),
  });

  const resetRun = useCallback((startImmediately: boolean) => {
    const g = gameRef.current;
    rewardGrantedRef.current = false;
    if (seasonNoticeTimerRef.current !== null) {
      window.clearTimeout(seasonNoticeTimerRef.current);
      seasonNoticeTimerRef.current = null;
    }
    g.phase = startImmediately ? 'playing' : 'ready';
    g.eeveeY = GROUND_Y;
    g.vy = 0;
    g.speed = BASE_SPEED;
    g.distance = 0;
    g.score = 0;
    g.lastMilestone = 0;
    g.seasonStage = 0;
    g.isNight = false;
    g.seasonFlashTimer = 0;
    g.jumpBufferUntil = 0;
    g.obstacles = [];
    g.nextSpawnDist = 155;

    setPhase(g.phase);
    setScoreUi(0);
    setIsNewRecord(false);
    setMilestoneFlash(false);
    setSeasonNotice(null);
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
      if (g.seasonFlashTimer > 0) {
        g.seasonFlashTimer = Math.max(0, g.seasonFlashTimer - dt);
      }

      // Nubes suaves incluso en espera
      const cloudBaseSpeed = g.phase === 'gameover' ? 0 : g.phase === 'ready' ? 42 : g.speed;
      for (const cloud of g.clouds) {
        cloud.x -= cloudBaseSpeed * cloud.speedFactor * dt;
        if (cloud.x + cloud.w < -12) {
          cloud.x = LOGIC_WIDTH + 12 + Math.random() * 30;
          cloud.y = 14 + Math.floor(Math.random() * 32);
        }
      }

      const activeSeason = SEASONS[Math.floor(g.score / SEASON_POINTS_STEP) % SEASONS.length];
      const activeIsNight = Math.floor(g.score / HALF_SEASON_STEP) % 2 === 1;
      const activeParticleKind =
        activeIsNight && activeSeason.nightParticleKind
          ? activeSeason.nightParticleKind
          : activeSeason.particleKind;

      // Partículas ambientales según la estación y ciclo día/noche activo
      if (activeParticleKind !== 'none' && g.phase !== 'gameover') {
        if (activeParticleKind === 'fireflies') {
          const speedDrift = g.phase === 'playing' ? (g.speed - BASE_SPEED) * 0.14 : 0;
          for (const p of g.particles) {
            p.x += (p.vx * 0.45 - speedDrift + Math.cos(g.animTime * 1.4 + p.phase) * 6) * dt;
            p.y += Math.sin(g.animTime * 2.2 + p.phase) * 8 * dt;

            if (p.y < GROUND_Y - 48 || p.y > GROUND_Y - 3) {
              p.y = GROUND_Y - 6 - Math.random() * 36;
            }
            if (p.x < -6) {
              p.x = LOGIC_WIDTH + 4 + Math.random() * 14;
              p.y = GROUND_Y - 6 - Math.random() * 36;
            }
          }
        } else {
          const windFactor = g.phase === 'playing' ? 1 + (g.speed - BASE_SPEED) * 0.004 : 0.75;
          for (const p of g.particles) {
            const baseVx =
              activeParticleKind === 'snow'
                ? p.vx * 0.45
                : activeParticleKind === 'leaves'
                  ? p.vx * 1.15
                  : p.vx;
            const sway =
              activeParticleKind === 'snow'
                ? Math.sin(g.animTime * 2.2 + p.phase) * 7
                : activeParticleKind === 'leaves'
                  ? Math.sin(g.animTime * 3.1 + p.phase) * 10
                  : Math.sin(g.animTime * 2.4 + p.phase) * 5;

            p.x += (baseVx * windFactor + sway) * dt;
            p.y += p.vy * dt;

            if (p.y > GROUND_Y + 2 || p.x < -6) {
              if (Math.random() < 0.65) {
                p.x = Math.random() * (LOGIC_WIDTH + 24);
                p.y = -3 - Math.random() * 8;
              } else {
                p.x = LOGIC_WIDTH + 3 + Math.random() * 12;
                p.y = Math.random() * (GROUND_Y * 0.7);
              }
            }
          }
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

          const nextSeasonStage = Math.floor(nextScore / SEASON_POINTS_STEP);
          const nextIsNight = Math.floor(nextScore / HALF_SEASON_STEP) % 2 === 1;
          const seasonChanged = nextSeasonStage > g.seasonStage;
          const nightChanged = nextIsNight !== g.isNight;

          if (seasonChanged || nightChanged) {
            g.seasonStage = nextSeasonStage;
            g.isNight = nextIsNight;
            g.seasonFlashTimer = SEASON_FLASH_DURATION;

            const seasonIndex = nextSeasonStage % SEASONS.length;
            const newSeason = SEASONS[seasonIndex];
            const isNewYear =
              seasonChanged &&
              seasonIndex === 0 &&
              Math.floor(nextScore / CYCLE_POINTS_STEP) >= 1;

            const noticeText = isNewYear
              ? '🎉 ¡Feliz Año Nuevo \\(ª·ª)/!'
              : nextIsNight
                ? newSeason.nightNoticeText
                : newSeason.noticeText;
            const noticeDuration = isNewYear ? NEW_YEAR_NOTICE_MS : SEASON_NOTICE_MS;

            setSeasonNotice(noticeText);
            if (seasonNoticeTimerRef.current !== null) {
              window.clearTimeout(seasonNoticeTimerRef.current);
            }
            seasonNoticeTimerRef.current = window.setTimeout(() => {
              setSeasonNotice(null);
              seasonNoticeTimerRef.current = null;
            }, noticeDuration);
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
      const season = SEASONS[Math.floor(g.score / SEASON_POINTS_STEP) % SEASONS.length];
      const isNight = Math.floor(g.score / HALF_SEASON_STEP) % 2 === 1;

      const farHillColor = isNight && season.nightFarHill ? season.nightFarHill : season.farHill;
      const farTreeColor = isNight && season.nightFarTree ? season.nightFarTree : season.farTree;
      const midPineColor = isNight && season.nightMidPine ? season.nightMidPine : season.midPine;
      const midOakColor = isNight && season.nightMidOak ? season.nightMidOak : season.midOak;
      const midOakAltColor =
        isNight && season.nightMidOakAlt ? season.nightMidOakAlt : season.midOakAlt;
      const grassTopColor = isNight && season.nightGrassTop ? season.nightGrassTop : season.grassTop;
      const grassBodyColor =
        isNight && season.nightGrassBody ? season.nightGrassBody : season.grassBody;
      const grassShadeColor =
        isNight && season.nightGrassShade ? season.nightGrassShade : season.grassShade;
      const dirtBodyColor = isNight && season.nightDirtBody ? season.nightDirtBody : season.dirtBody;
      const dirtTopColor = isNight && season.nightDirtTop ? season.nightDirtTop : season.dirtTop;
      const pebbleDarkColor =
        isNight && season.nightPebbleDark ? season.nightPebbleDark : season.pebbleDark;
      const pebbleLightColor =
        isNight && season.nightPebbleLight ? season.nightPebbleLight : season.pebbleLight;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;

      // Cielo estacional por bandas pixeladas (día/noche cada 500 puntos)
      ctx.fillStyle = isNight ? season.nightSkyTop : season.skyTop;
      ctx.fillRect(0, 0, LOGIC_WIDTH * RENDER_SCALE, 46 * RENDER_SCALE);
      ctx.fillStyle = isNight ? season.nightSkyMid : season.skyMid;
      ctx.fillRect(0, 46 * RENDER_SCALE, LOGIC_WIDTH * RENDER_SCALE, 46 * RENDER_SCALE);
      ctx.fillStyle = isNight ? season.nightSkyLow : season.skyLow;
      ctx.fillRect(0, 92 * RENDER_SCALE, LOGIC_WIDTH * RENDER_SCALE, 44 * RENDER_SCALE);

      // Toque cálido dorado en el horizonte durante Verano Día
      if (season.id === 'summer' && !isNight) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(0, 118 * RENDER_SCALE, LOGIC_WIDTH * RENDER_SCALE, 18 * RENDER_SCALE);
      }

      ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);

      // Capa lejana de arbolitos y colinas (parallax 0.25x)
      const farOffset = Math.floor(g.distance * 0.25) % 72;
      for (let rx = -farOffset - 72; rx < LOGIC_WIDTH + 72; rx += 72) {
        ctx.fillStyle = farHillColor;
        ctx.fillRect(rx, GROUND_Y - 16, 44, 16);
        ctx.fillRect(rx + 8, GROUND_Y - 22, 28, 6);
        ctx.fillRect(rx + 42, GROUND_Y - 12, 30, 12);
        ctx.fillStyle = farTreeColor;
        ctx.fillRect(rx + 50, GROUND_Y - 26, 10, 14);
        ctx.fillRect(rx + 52, GROUND_Y - 31, 6, 5);
        if (season.snowyCanopy) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(rx + 8, GROUND_Y - 22, 28, 2);
          ctx.fillRect(rx + 52, GROUND_Y - 31, 6, 2);
          ctx.fillRect(rx + 50, GROUND_Y - 26, 10, 2);
        }
      }

      // Capa media de siluetas de árboles del claro (parallax 0.45x)
      const midOffset = Math.floor(g.distance * 0.45) % 88;
      for (let mx = -midOffset - 88; mx < LOGIC_WIDTH + 88; mx += 88) {
        if (season.id === 'summer') {
          // Palmera tropical y follaje esmeralda para diferenciar Verano
          ctx.fillStyle = isNight ? '#451a03' : '#92400e';
          ctx.fillRect(mx + 16, GROUND_Y - 12, 3, 12);
          ctx.fillRect(mx + 17, GROUND_Y - 22, 3, 10);
          ctx.fillRect(mx + 18, GROUND_Y - 30, 3, 8);
          ctx.fillStyle = midPineColor;
          ctx.fillRect(mx + 8, GROUND_Y - 31, 10, 3);
          ctx.fillRect(mx + 6, GROUND_Y - 28, 5, 2);
          ctx.fillRect(mx + 21, GROUND_Y - 31, 10, 3);
          ctx.fillRect(mx + 28, GROUND_Y - 28, 5, 2);
          ctx.fillStyle = midOakColor;
          ctx.fillRect(mx + 12, GROUND_Y - 34, 15, 3);
          ctx.fillRect(mx + 15, GROUND_Y - 36, 9, 2);

          // Segunda palmera más baja o arbusto esmeralda
          ctx.fillStyle = isNight ? '#451a03' : '#92400e';
          ctx.fillRect(mx + 60, GROUND_Y - 10, 3, 10);
          ctx.fillRect(mx + 59, GROUND_Y - 20, 3, 10);
          ctx.fillStyle = midOakAltColor;
          ctx.fillRect(mx + 51, GROUND_Y - 22, 9, 3);
          ctx.fillRect(mx + 61, GROUND_Y - 22, 9, 3);
          ctx.fillRect(mx + 54, GROUND_Y - 25, 13, 3);
        } else {
          // Pino lejano
          ctx.fillStyle = midPineColor;
          ctx.fillRect(mx + 12, GROUND_Y - 22, 16, 22);
          ctx.fillRect(mx + 15, GROUND_Y - 29, 10, 7);
          ctx.fillRect(mx + 18, GROUND_Y - 34, 4, 5);
          // Roble lejano (alterna tonos cálidos en otoño)
          const useAltOak = Math.abs(Math.round((mx + midOffset) / 88)) % 2 === 1;
          ctx.fillStyle = useAltOak ? midOakAltColor : midOakColor;
          ctx.fillRect(mx + 50, GROUND_Y - 20, 22, 20);
          ctx.fillRect(mx + 54, GROUND_Y - 25, 14, 5);

          if (season.snowyCanopy) {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(mx + 18, GROUND_Y - 34, 4, 2);
            ctx.fillRect(mx + 15, GROUND_Y - 29, 10, 2);
            ctx.fillRect(mx + 12, GROUND_Y - 22, 16, 2);
            ctx.fillRect(mx + 54, GROUND_Y - 25, 14, 2);
            ctx.fillRect(mx + 50, GROUND_Y - 20, 22, 2);
          }
        }
      }

      // Suelo: borde de hierba o nieve y sendero en scroll continuo
      ctx.fillStyle = grassBodyColor;
      ctx.fillRect(0, GROUND_Y, LOGIC_WIDTH, 6);
      ctx.fillStyle = grassTopColor;
      ctx.fillRect(0, GROUND_Y, LOGIC_WIDTH, 2);

      const groundOffset = Math.floor(g.distance) % 24;
      for (let gx = -groundOffset; gx < LOGIC_WIDTH + 24; gx += 24) {
        ctx.fillStyle = grassTopColor;
        ctx.fillRect(gx + 3, GROUND_Y - 1, 2, 1);
        ctx.fillRect(gx + 15, GROUND_Y - 1, 1, 1);
        ctx.fillStyle = grassShadeColor;
        ctx.fillRect(gx + 9, GROUND_Y + 3, 4, 2);
      }

      ctx.fillStyle = dirtBodyColor;
      ctx.fillRect(0, GROUND_Y + 6, LOGIC_WIDTH, LOGIC_HEIGHT - GROUND_Y - 6);
      ctx.fillStyle = dirtTopColor;
      ctx.fillRect(0, GROUND_Y + 6, LOGIC_WIDTH, 2);

      const pebbleOffset = Math.floor(g.distance) % 48;
      for (let px = -pebbleOffset; px < LOGIC_WIDTH + 48; px += 48) {
        ctx.fillStyle = pebbleDarkColor;
        ctx.fillRect(px + 6, GROUND_Y + 12, 4, 2);
        ctx.fillRect(px + 28, GROUND_Y + 19, 5, 2);
        ctx.fillStyle = pebbleLightColor;
        ctx.fillRect(px + 18, GROUND_Y + 15, 3, 1);
        ctx.fillRect(px + 38, GROUND_Y + 24, 2, 2);
      }

      // Velo nocturno ligero sobre fondo, árboles y suelo antes de obstáculos y Eevee
      if (isNight) {
        ctx.fillStyle =
          season.id === 'summer' ? 'rgba(15, 12, 41, 0.2)' : 'rgba(15, 23, 42, 0.28)';
        ctx.fillRect(0, 0, LOGIC_WIDTH, LOGIC_HEIGHT);
      }

      // Estrellas suaves en cielo nocturno o invernal
      if (isNight || season.showStars) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
        for (const star of WINTER_STARS) {
          ctx.fillRect(star.x, star.y, 1, 1);
        }
        if (isNight) {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
          for (const star of NIGHT_EXTRA_STARS) {
            ctx.fillRect(star.x, star.y, 1, 1);
          }
        }
      }

      // Luna brillante de noche o sol/astro diurno según estación
      if (isNight) {
        const moonSize = 16;
        const moonX = Math.round(317 - moonSize / 2);
        const moonY = Math.round(25 - moonSize / 2);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.32)';
        ctx.fillRect(moonX - 3, moonY - 3, moonSize + 6, moonSize + 6);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(moonX, moonY, moonSize, moonSize);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(moonX + 2, moonY + 2, moonSize - 4, moonSize - 4);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(moonX + 4, moonY + 5, 3, 3);
        ctx.fillRect(moonX + 10, moonY + 9, 2, 2);
        ctx.fillRect(moonX + 8, moonY + 4, 2, 1);
      } else {
        const celSize = season.celestialSize;
        const celX = Math.round(317 - celSize / 2);
        const celY = Math.round(25 - celSize / 2);
        ctx.fillStyle = season.celestialGlow;
        ctx.fillRect(celX - 3, celY - 3, celSize + 6, celSize + 6);
        if (season.id === 'summer') {
          // Rayos dorados pixel art alrededor del sol intenso de verano
          const rayPulse = Math.floor(g.animTime * 2.5) % 2 === 0;
          const rayLen = rayPulse ? 6 : 4;
          ctx.fillStyle = '#fde047';
          ctx.fillRect(316, celY - rayLen - 1, 2, rayLen);
          ctx.fillRect(316, celY + celSize + 1, 2, rayLen);
          ctx.fillRect(celX - rayLen - 1, 24, rayLen, 2);
          ctx.fillRect(celX + celSize + 1, 24, rayLen, 2);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(celX - 4, celY - 4, 3, 3);
          ctx.fillRect(celX + celSize + 1, celY - 4, 3, 3);
          ctx.fillRect(celX - 4, celY + celSize + 1, 3, 3);
          ctx.fillRect(celX + celSize + 1, celY + celSize + 1, 3, 3);
        }
        ctx.fillStyle = season.celestialOuter;
        ctx.fillRect(celX, celY, celSize, celSize);
        ctx.fillStyle = season.celestialInner;
        ctx.fillRect(celX + 3, celY + 3, celSize - 6, celSize - 6);
      }

      // Nubes
      for (const cloud of g.clouds) {
        drawPixelCloud(ctx, cloud.x, cloud.y, cloud.w, season, isNight);
      }

      // Obstáculos (rocas y arbustos dibujados directo para compatibilidad total con Brave/móvil)
      for (const obs of g.obstacles) {
        drawRunnerObstacle(ctx, obs.kind, Math.round(obs.x), GROUND_Y - obs.h, season);
      }

      // Sombra de Eevee (se encoge al saltar)
      const jumpHeight = Math.max(0, GROUND_Y - g.eeveeY);
      const shadowHalf = Math.max(4, Math.round(9 - jumpHeight * 0.1));
      ctx.fillStyle = season.shadowColor;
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

      // Partículas ambientales sutiles (pétalos, hojas, copos o luciérnagas nocturnas)
      const renderParticleKind =
        isNight && season.nightParticleKind ? season.nightParticleKind : season.particleKind;
      if (renderParticleKind !== 'none') {
        ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        const colors =
          isNight && season.nightParticleColors
            ? season.nightParticleColors
            : season.particleColors;
        for (const p of g.particles) {
          const rx = Math.round(p.x);
          const ry = Math.round(p.y);
          if (renderParticleKind === 'fireflies') {
            const blink = Math.sin(g.animTime * 3.8 + p.phase * 2.1);
            if (blink > 0.25) {
              ctx.fillStyle = 'rgba(254, 240, 138, 0.26)';
              ctx.fillRect(rx - 1, ry - 1, 3, 3);
            }
            if (blink > -0.35) {
              ctx.fillStyle = colors[p.colorIdx % colors.length];
              ctx.fillRect(rx, ry, p.size > 1 ? 2 : 1, 1);
            } else {
              ctx.fillStyle = 'rgba(190, 242, 100, 0.35)';
              ctx.fillRect(rx, ry, 1, 1);
            }
          } else {
            ctx.fillStyle = colors[p.colorIdx % colors.length];
            if (renderParticleKind === 'leaves') {
              ctx.fillRect(rx, ry, p.size + 1, p.size);
            } else if (renderParticleKind === 'petals') {
              ctx.fillRect(rx, ry, p.size + 1, 1);
            } else {
              ctx.fillRect(rx, ry, p.size, p.size);
            }
          }
        }
      }

      // Destello sutil al cambiar de estación (0.35s)
      if (g.seasonFlashTimer > 0) {
        ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        const alpha = (g.seasonFlashTimer / SEASON_FLASH_DURATION) * 0.28;
        ctx.fillStyle = `rgba(${season.flashColor}, ${alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, LOGIC_WIDTH, LOGIC_HEIGHT);
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      if (seasonNoticeTimerRef.current !== null) {
        window.clearTimeout(seasonNoticeTimerRef.current);
        seasonNoticeTimerRef.current = null;
      }
    };
  }, [resetRun, triggerJumpOrStart]);

  const currentSeason = SEASONS[Math.floor(scoreUi / SEASON_POINTS_STEP) % SEASONS.length];
  const isNightUi = Math.floor(scoreUi / HALF_SEASON_STEP) % 2 === 1;
  const seasonHudLabel = isNightUi ? `🌙 ${currentSeason.label} (Noche)` : currentSeason.label;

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
          <span
            className={`stat-pill eevee-runner-season is-season-${currentSeason.id}`}
            title="La estación cambia cada 1000 puntos y el ciclo día/noche cada 500"
          >
            {seasonHudLabel}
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

        {seasonNotice && (
          <div
            className={`eevee-runner-season-toast is-season-${currentSeason.id}`}
            role="status"
            aria-live="polite"
          >
            {seasonNotice}
          </div>
        )}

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
