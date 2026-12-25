import { useEffect, useRef, useState } from 'react';
import {
  resolveEeveeSprite,
  vectorToDirection,
  type FacingDirection,
  type SpriteFrame,
} from './eevee/eeveeSprites';
import { resolveZoruaSprite } from './eevee/zoruaSprites';
import { EeveePlainZone } from './EeveePlainZone';
import { EeveeRunnerGame } from './EeveeRunnerGame';
import { ForestMusicControl } from './ForestMusicControl';
import { LilypadGame } from './LilypadGame';
import { MudkipLagoonZone } from './MudkipLagoonZone';
import { PokeCoinIcon } from './PokeCoinIcon';
import {
  clampAndCollide,
  createGroundCanvas,
  createPropSprites,
  findHidingCover,
  FOREST_POND,
  FOREST_PROPS,
  HIDING_SPOTS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type ForestProp,
  type HidingSpot,
} from './eevee/forestAssets';

interface EeveeForestGameProps {
  onBack: () => void;
  onEarnPesos?: (amount: number) => void;
}

type HideStatus =
  | { hidden: true; label: string; detail: string }
  | { hidden: false; label: string; detail: string };

type ZoruaMode = 'roaming' | 'menu' | 'talking' | 'hiding';
type ForestView = 'forest' | 'runner' | 'lagoon' | 'lilypad' | 'plain';

interface ZoruaOverlayPos {
  leftPct: number;
  topPct: number;
  below: boolean;
}

interface ZoruaDialogState extends ZoruaOverlayPos {
  text: string;
}

interface TeleportParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const EEVEE_SPEED = 72; // píxeles lógicos por segundo
const ZORUA_SPEED = 36; // caminata tranquila por el claro
const ZORUA_INTERACT_RADIUS = 48; // distancia lógica para abrir menú en modo normal
const ZORUA_FOUND_RADIUS = 50; // distancia lógica máxima para encontrar a Zorua escondido
const ZORUA_HIDDEN_HINT_RADIUS = 28; // solo mostrar pista muy de cerca cuando está escondido
const ZORUA_TALK_DURATION = 3.5; // segundos que dura el globo "The game"
const ZORUA_FOUND_TALK_DURATION = 4.5; // segundos que dura la frase tras encontrarlo
const WORLD_RENDER_SCALE = 3; // 360x220 -> 1080x660 (píxeles enteros nítidos)
const CHARACTER_PIXEL_SCALE = 4; // drawScale = 4/3 respecto al mundo, 4x4 px exactos por píxel de sprite

const TELEPORT_COLORS = ['#7c3aed', '#a855f7', '#4c1d95', '#1e1b4b', '#e9d5ff'];

const FIREFLIES = [
  { baseX: 74, baseY: 72, phase: 0.4, speed: 1.1 },
  { baseX: 162, baseY: 102, phase: 1.7, speed: 0.9 },
  { baseX: 244, baseY: 94, phase: 2.8, speed: 1.3 },
  { baseX: 128, baseY: 158, phase: 4.1, speed: 1.0 },
  { baseX: 266, baseY: 150, phase: 5.2, speed: 1.2 },
];

/** Elige un punto caminable aleatorio cerca de la posición actual de Zorua con camino despejado. */
function pickZoruaTarget(curX: number, curY: number): { x: number; y: number } {
  for (let i = 0; i < 20; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 36 + Math.random() * 68;
    const rx = Math.max(26, Math.min(WORLD_WIDTH - 26, curX + Math.cos(angle) * radius));
    const ry = Math.max(38, Math.min(WORLD_HEIGHT - 18, curY + Math.sin(angle) * radius));
    const clamped = clampAndCollide(rx, ry);
    const shifted = Math.hypot(clamped.x - rx, clamped.y - ry);
    const travelDist = Math.hypot(clamped.x - curX, clamped.y - curY);
    if (shifted < 1.5 && travelDist >= 20) {
      // Comprobar que el tramo inicial no choque de frente contra un tronco o arbusto
      let clearPath = true;
      for (const t of [0.25, 0.5, 0.75]) {
        const mx = curX + (clamped.x - curX) * t;
        const my = curY + (clamped.y - curY) * t;
        const mClamped = clampAndCollide(mx, my);
        if (Math.hypot(mClamped.x - mx, mClamped.y - my) >= 1.5) {
          clearPath = false;
          break;
        }
      }
      if (clearPath) {
        return clamped;
      }
    }
  }
  return clampAndCollide(
    30 + Math.random() * (WORLD_WIDTH - 60),
    42 + Math.random() * (WORLD_HEIGHT - 64)
  );
}

/** Elige un escondite al azar evitando el más cercano inmediato al jugador. */
function pickRandomHidingSpot(eeveeX: number, eeveeY: number): HidingSpot {
  const sorted = [...HIDING_SPOTS].sort(
    (a, b) => Math.hypot(a.x - eeveeX, a.y - eeveeY) - Math.hypot(b.x - eeveeX, b.y - eeveeY)
  );
  const farCandidates = sorted.filter((spot) => Math.hypot(spot.x - eeveeX, spot.y - eeveeY) >= 80);
  const pool =
    farCandidates.length >= 4
      ? farCandidates
      : sorted.length > 2
        ? sorted.slice(2)
        : sorted.slice(1);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Selecciona la frase al encontrar a Zorua respetando exactamente las probabilidades pedidas. */
function pickFoundZoruaMessage(): string {
  const roll = Math.random();
  if (roll < 0.5) {
    const comunes = [
      'Lptm no me se esconder pipipipi',
      'Fueron por las pendejadas muy pendejas',
      'Taco taco burrito',
    ];
    return comunes[Math.floor(Math.random() * comunes.length)];
  }
  if (roll < 0.85) {
    return 'Por esto te ganaste... DOS trozos de pizza';
  }
  if (roll < 0.95) {
    return 'El apocalipsis empiesara';
  }
  const legendarias = [
    'Viva la Verocracia \\(ª-ª)/',
    'Enveces la vida no es como uno quiere',
  ];
  return legendarias[Math.floor(Math.random() * legendarias.length)];
}

/** Calcula la posición porcentual de un globo o menú sobre Zorua dentro del lienzo. */
function computeZoruaOverlayPos(zx: number, zy: number, belowThreshold = 62): ZoruaOverlayPos {
  const leftPct = Math.max(18, Math.min(82, (zx / WORLD_WIDTH) * 100));
  const below = zy < belowThreshold;
  const topPct = below ? ((zy + 6) / WORLD_HEIGHT) * 100 : ((zy - 34) / WORLD_HEIGHT) * 100;
  return { leftPct, topPct, below };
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

export function EeveeForestGame({ onBack, onEarnPesos }: EeveeForestGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shellRef = useRef<HTMLElement>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const virtualDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const crouchToggleRef = useRef<boolean>(false);
  const particlesRef = useRef<TeleportParticle[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  // Estado mutable compartido entre el bucle del canvas y los eventos de clic/teclado
  const eeveePosRef = useRef({ x: 176, y: 132 });
  const eeveeInitialDirRef = useRef<FacingDirection>('down');
  const zoruaStateRef = useRef({
    x: 152,
    y: 120,
    direction: 'down' as FacingDirection,
    isMoving: false,
    mode: 'roaming' as ZoruaMode,
    hiddenSpot: null as HidingSpot | null,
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
  const [nearHintText, setNearHintText] = useState<string | null>(null);
  const [zoruaModeUi, setZoruaModeUi] = useState<ZoruaMode>('roaming');
  const [zoruaMenuPos, setZoruaMenuPos] = useState<ZoruaOverlayPos | null>(null);
  const [zoruaDialog, setZoruaDialog] = useState<ZoruaDialogState | null>(null);
  const [activeView, setActiveView] = useState<ForestView>('forest');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rewardToast, setRewardToast] = useState<string | null>(null);

  /** Sale de la Fullscreen API nativa y libera el bloqueo de orientación si estaban activos. */
  function releaseNativeFullscreen() {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      try {
        const exitPromise = doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.();
        if (exitPromise && typeof (exitPromise as Promise<void>).catch === 'function') {
          (exitPromise as Promise<void>).catch(() => {});
        }
      } catch {
        // Ignorar si el navegador ya salió de pantalla completa
      }
    }
    try {
      screen.orientation?.unlock?.();
    } catch {
      // Ignorar si el navegador no soporta orientación programática
    }
  }

  /** Activa o desactiva el modo pantalla completa (CSS + API nativa con fallback). */
  function handleToggleFullscreen() {
    if (isFullscreen) {
      setIsFullscreen(false);
      releaseNativeFullscreen();
      return;
    }

    setIsFullscreen(true);
    const el = shellRef.current as
      | (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    if (el) {
      try {
        const req = el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.();
        if (req && typeof (req as Promise<void>).catch === 'function') {
          (req as Promise<void>).catch(() => {});
        }
      } catch {
        // El modo CSS .is-fullscreen mantiene la experiencia completa aunque falle la API nativa
      }
    }
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (lockType: string) => Promise<void>;
      };
      orientation?.lock?.('landscape')?.catch(() => {});
    } catch {
      // Algunos navegadores móviles no permiten bloquear orientación
    }
  }

  function handleBackToPokedle() {
    setIsFullscreen(false);
    releaseNativeFullscreen();
    onBack();
  }

  useEffect(() => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };

    function onFullscreenChange() {
      const activeNative = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      if (!activeNative) {
        setIsFullscreen(false);
        try {
          screen.orientation?.unlock?.();
        } catch {
          // Ignorar
        }
      } else {
        setIsFullscreen(true);
      }
    }

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      releaseNativeFullscreen();
    };
  }, []);

  function spawnTeleportBurst(cx: number, cy: number) {
    const burst: TeleportParticle[] = [];
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.4;
      const speed = 18 + Math.random() * 34;
      const maxLife = 0.35 + Math.random() * 0.25;
      burst.push({
        x: cx + (Math.random() - 0.5) * 8,
        y: cy - 10 + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        size: i % 3 === 0 ? 3 : 2,
        life: maxLife,
        maxLife,
        color: TELEPORT_COLORS[i % TELEPORT_COLORS.length],
      });
    }
    particlesRef.current.push(...burst);
  }

  function faceZoruaTowardEevee() {
    const zorua = zoruaStateRef.current;
    const eevee = eeveePosRef.current;
    const dx = eevee.x - zorua.x;
    const dy = eevee.y - zorua.y;
    if (Math.hypot(dx, dy) > 0.5) {
      zorua.direction = vectorToDirection(dx, dy);
    }
  }

  function openZoruaMenu() {
    const zorua = zoruaStateRef.current;
    if (zorua.mode !== 'roaming') return;
    zorua.mode = 'menu';
    zorua.isMoving = false;
    zorua.target = null;
    faceZoruaTowardEevee();
    setZoruaModeUi('menu');
    setZoruaDialog(null);
    setZoruaMenuPos(computeZoruaOverlayPos(zorua.x, zorua.y, 82));
  }

  function closeZoruaMenu() {
    const zorua = zoruaStateRef.current;
    if (zorua.mode !== 'menu') return;
    zorua.mode = 'roaming';
    zorua.pauseTimer = randomZoruaPause();
    setZoruaModeUi('roaming');
    setZoruaMenuPos(null);
  }

  function startZoruaSpeech(text: string, duration: number) {
    const zorua = zoruaStateRef.current;
    zorua.mode = 'talking';
    zorua.isMoving = false;
    zorua.target = null;
    zorua.hiddenSpot = null;
    zorua.talkTimer = duration;
    faceZoruaTowardEevee();

    setZoruaModeUi('talking');
    setZoruaMenuPos(null);
    setZoruaDialog({
      ...computeZoruaOverlayPos(zorua.x, zorua.y, 62),
      text,
    });
  }

  function handleChooseTalk() {
    startZoruaSpeech('The game', ZORUA_TALK_DURATION);
  }

  function handleChooseHideAndSeek() {
    const zorua = zoruaStateRef.current;
    const eevee = eeveePosRef.current;
    const spot = pickRandomHidingSpot(eevee.x, eevee.y);

    // Efecto morado/oscuro solo en el origen para no delatar el escondite
    spawnTeleportBurst(zorua.x, zorua.y);

    zorua.x = spot.x;
    zorua.y = spot.y;
    zorua.direction = 'down';
    zorua.isMoving = false;
    zorua.target = null;
    zorua.hiddenSpot = spot;
    zorua.mode = 'hiding';
    zorua.talkTimer = 0;

    setZoruaMenuPos(null);
    setZoruaDialog(null);
    setZoruaModeUi('hiding');
  }

  function handleFoundZorua() {
    const zorua = zoruaStateRef.current;
    if (zorua.mode !== 'hiding') return;
    spawnTeleportBurst(zorua.x, zorua.y);
    const phrase = pickFoundZoruaMessage();
    startZoruaSpeech(phrase, ZORUA_FOUND_TALK_DURATION);
    onEarnPesos?.(10);
    setRewardToast('+10 pesos');
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setRewardToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }

  function handleSurrenderHideAndSeek() {
    const zorua = zoruaStateRef.current;
    if (zorua.mode !== 'hiding') return;
    spawnTeleportBurst(zorua.x, zorua.y);
    zorua.mode = 'roaming';
    zorua.hiddenSpot = null;
    zorua.pauseTimer = 0.4;
    zorua.target = pickZoruaTarget(zorua.x, zorua.y);
    zorua.walkTimer = 2.0;
    setZoruaModeUi('roaming');
  }

  function handleChooseRunner() {
    const zorua = zoruaStateRef.current;
    zorua.mode = 'roaming';
    zorua.hiddenSpot = null;
    zorua.isMoving = false;
    zorua.target = null;
    zorua.pauseTimer = randomZoruaPause();

    keysRef.current.clear();
    virtualDirRef.current = { dx: 0, dy: 0 };
    targetRef.current = null;
    crouchToggleRef.current = false;

    setIsCrouchingUi(false);
    setNearHintText(null);
    setZoruaMenuPos(null);
    setZoruaDialog(null);
    setZoruaModeUi('roaming');
    setActiveView('runner');
  }

  function handleBackFromRunner() {
    const zorua = zoruaStateRef.current;
    zorua.mode = 'roaming';
    zorua.hiddenSpot = null;
    zorua.isMoving = false;
    zorua.pauseTimer = 0.5;
    zorua.target = pickZoruaTarget(zorua.x, zorua.y);
    zorua.walkTimer = 2.0;

    keysRef.current.clear();
    virtualDirRef.current = { dx: 0, dy: 0 };
    targetRef.current = null;

    setZoruaMenuPos(null);
    setZoruaDialog(null);
    setZoruaModeUi('roaming');
    setActiveView('forest');
  }

  function handleEnterLagoon() {
    const zorua = zoruaStateRef.current;
    if (zorua.mode === 'menu') {
      zorua.mode = 'roaming';
      zorua.pauseTimer = randomZoruaPause();
    }
    keysRef.current.clear();
    virtualDirRef.current = { dx: 0, dy: 0 };
    targetRef.current = null;
    crouchToggleRef.current = false;

    setIsCrouchingUi(false);
    setNearHintText(null);
    setZoruaMenuPos(null);
    setZoruaDialog(null);
    setActiveView('lagoon');
  }

  function handleReturnFromLagoon() {
    keysRef.current.clear();
    virtualDirRef.current = { dx: 0, dy: 0 };
    targetRef.current = null;
    crouchToggleRef.current = false;

    // Reaparece un poco arriba del borde sur para no rebotar de vuelta a la laguna
    eeveePosRef.current = { x: 180, y: WORLD_HEIGHT - 28 };
    eeveeInitialDirRef.current = 'up';
    setIsCrouchingUi(false);
    setActiveView('forest');
  }

  function handleEnterPlain() {
    const zorua = zoruaStateRef.current;
    if (zorua.mode === 'menu') {
      zorua.mode = 'roaming';
      zorua.pauseTimer = randomZoruaPause();
    }
    keysRef.current.clear();
    virtualDirRef.current = { dx: 0, dy: 0 };
    targetRef.current = null;
    crouchToggleRef.current = false;

    setIsCrouchingUi(false);
    setNearHintText(null);
    setZoruaMenuPos(null);
    setZoruaDialog(null);
    setActiveView('plain');
  }

  function handleReturnFromPlain() {
    keysRef.current.clear();
    virtualDirRef.current = { dx: 0, dy: 0 };
    targetRef.current = null;
    crouchToggleRef.current = false;

    // Reaparece un poco más abajo del borde norte mirando hacia abajo para evitar rebote
    eeveePosRef.current = { x: 180, y: 38 };
    eeveeInitialDirRef.current = 'down';
    setIsCrouchingUi(false);
    setActiveView('forest');
  }

  useEffect(() => {
    if (activeView !== 'forest') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let exitedToLagoon = false;
    let exitedToPlain = false;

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
      direction: eeveeInitialDirRef.current,
      lastHorizontal: 'left' as 'left' | 'right',
      isMoving: false,
      animTime: 0,
      lastHideKey: '',
      lastNearHint: null as string | null,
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

      if (e.code === 'Escape' && !e.repeat) {
        if (zoruaStateRef.current.mode === 'menu') {
          e.preventDefault();
          closeZoruaMenu();
        }
        return;
      }

      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
        const zorua = zoruaStateRef.current;
        const dist = Math.hypot(state.x - zorua.x, state.y - zorua.y);
        if (zorua.mode === 'roaming' && dist <= ZORUA_INTERACT_RADIUS) {
          e.preventDefault();
          openZoruaMenu();
        } else if (zorua.mode === 'hiding' && dist <= ZORUA_FOUND_RADIUS) {
          e.preventDefault();
          handleFoundZorua();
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
        if (zoruaStateRef.current.mode === 'menu') {
          closeZoruaMenu();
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

        // Transición automática hacia la Laguna de Mudkip al caminar al borde sur del sendero
        if (
          !exitedToLagoon &&
          state.y >= WORLD_HEIGHT - 12.5 &&
          state.x >= 146 &&
          state.x <= 214 &&
          ny > 0.2
        ) {
          exitedToLagoon = true;
          handleEnterLagoon();
          return;
        }

        // Transición automática hacia la Llanura de Eevee al caminar hacia arriba por el sendero norte
        if (
          !exitedToPlain &&
          state.y <= 24.5 &&
          state.x >= 148 &&
          state.x <= 210 &&
          ny < -0.2
        ) {
          exitedToPlain = true;
          handleEnterPlain();
          return;
        }
      } else {
        state.isMoving = false;
      }

      eeveePosRef.current.x = state.x;
      eeveePosRef.current.y = state.y;

      // 1b. Comportamiento de Zorua según su modo actual
      const zorua = zoruaStateRef.current;
      if (zorua.mode === 'menu') {
        zorua.isMoving = false;
        faceZoruaTowardEevee();
      } else if (zorua.mode === 'talking') {
        zorua.talkTimer = Math.max(0, zorua.talkTimer - dt);
        zorua.isMoving = false;
        faceZoruaTowardEevee();
        if (zorua.talkTimer === 0) {
          zorua.mode = 'roaming';
          zorua.pauseTimer = 0.35;
          setZoruaDialog(null);
          setZoruaModeUi('roaming');
        }
      } else if (zorua.mode === 'hiding') {
        // Quieto e inmóvil en Idle mirando hacia abajo detrás del escondite
        zorua.isMoving = false;
        zorua.direction = 'down';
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

      // Actualizar partículas de teletransporte
      if (particlesRef.current.length > 0) {
        const alive: TeleportParticle[] = [];
        for (const p of particlesRef.current) {
          p.life -= dt;
          if (p.life > 0) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.92;
            p.vy *= 0.92;
            alive.push(p);
          }
        }
        particlesRef.current = alive;
      }

      // Comprobar cercanía entre Eevee y Zorua (sin regalar su escondite desde lejos)
      const distToZorua = Math.hypot(state.x - zorua.x, state.y - zorua.y);
      let nextHint: string | null = null;
      if (zorua.mode === 'roaming' && distToZorua <= ZORUA_INTERACT_RADIUS) {
        nextHint = 'roaming';
      } else if (zorua.mode === 'hiding' && distToZorua <= ZORUA_HIDDEN_HINT_RADIUS) {
        nextHint = 'hiding-close';
      }

      if (nextHint !== state.lastNearHint) {
        state.lastNearHint = nextHint;
        setNearHintText(nextHint);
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
          let detail = 'Detrás de un árbol';
          if (cover.kind === 'bush' || cover.kind === 'berry-bush') {
            detail = 'Detrás de un arbusto';
          } else if (cover.kind === 'rose-bush-red' || cover.kind === 'rose-bush-pink') {
            detail = 'Detrás de un rosal';
          }
          setHideStatus({
            hidden: true,
            label: 'Escondido',
            detail,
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

      // Señal sutil en el sendero norte indicando el camino a la Llanura de Eevee
      const northBounce = Math.floor(state.animTime * 2.5) % 2;
      ctx.fillStyle = 'rgba(17, 24, 39, 0.55)';
      ctx.fillRect(156, 3, 48, 11);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▲ Llanura', 180, 11 - northBounce);

      // Señal sutil en el sendero sur indicando el camino a la Laguna de Mudkip
      const southBounce = Math.floor(state.animTime * 2.5) % 2;
      ctx.fillStyle = 'rgba(17, 24, 39, 0.55)';
      ctx.fillRect(156, WORLD_HEIGHT - 14, 48, 11);
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('▼ Laguna', 180, WORLD_HEIGHT - 6 + southBounce);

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

      // 3. Y-sorting: árboles, arbustos, rosales, tocones, Eevee y Zorua ordenados por su Y base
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

      // 4. Partículas de teletransporte (puff morado/oscuro)
      for (const p of particlesRef.current) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // 5. Luciérnagas suaves sobre el claro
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
  }, [activeView]);

  function handleCanvasPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
    const wy = ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;

    const zorua = zoruaStateRef.current;
    const eevee = eeveePosRef.current;

    if (zorua.mode === 'menu') {
      closeZoruaMenu();
    }

    if (zorua.mode === 'roaming') {
      const hitZorua =
        Math.abs(wx - zorua.x) <= 18 && wy >= zorua.y - 36 && wy <= zorua.y + 4;
      if (hitZorua) {
        openZoruaMenu();
        return;
      }
    } else if (zorua.mode === 'hiding') {
      // Hitbox generoso alrededor de Zorua o del arbusto/árbol que lo oculta si Eevee está cerca
      const distToZorua = Math.hypot(eevee.x - zorua.x, eevee.y - zorua.y);
      const hitZoruaArea =
        Math.abs(wx - zorua.x) <= 26 && wy >= zorua.y - 40 && wy <= zorua.y + 10;

      const hidingProp = zorua.hiddenSpot
        ? FOREST_PROPS.find((p) => p.id === zorua.hiddenSpot?.propId)
        : null;
      const hitPropArea = hidingProp
        ? Math.abs(wx - hidingProp.x) <= 28 &&
          wy >= hidingProp.y - 48 &&
          wy <= hidingProp.y + 8
        : false;

      if (distToZorua <= ZORUA_FOUND_RADIUS && (hitZoruaArea || hitPropArea)) {
        handleFoundZorua();
        return;
      }
    }

    crouchToggleRef.current = false;
    setIsCrouchingUi(false);
    targetRef.current = clampAndCollide(wx, wy);
  }

  function setVirtualDir(dx: number, dy: number) {
    if (dx !== 0 || dy !== 0) {
      if (zoruaStateRef.current.mode === 'menu') {
        closeZoruaMenu();
      }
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
    <section
      ref={shellRef}
      className={`eevee-forest-shell retro-panel ${isFullscreen ? 'is-fullscreen' : ''}`}
    >
      <div className="eevee-forest-header">
        <div className="eevee-forest-title-group">
          <button type="button" className="retro-btn btn-secondary" onClick={handleBackToPokedle}>
            ← Volver al Pokédle
          </button>
          <div>
            <h2>
              {activeView === 'runner'
                ? 'Carrera de saltos'
                : activeView === 'lagoon'
                  ? 'Laguna de Mudkip'
                  : activeView === 'lilypad'
                    ? 'Salto en nenúfares (4×4)'
                    : activeView === 'plain'
                      ? 'Llanura de Eevee'
                      : 'Claro de Eevee'}
            </h2>
            <p className="eevee-forest-sub">
              {activeView === 'runner'
                ? 'Salta rocas y arbustos con Eevee por el sendero del bosque'
                : activeView === 'lagoon'
                  ? 'Cruza las piedras y nenúfares para hablar con Mudkip o jugar al minijuego 4×4'
                  : activeView === 'lilypad'
                    ? 'Salta hasta 2 nenúfares para recoger monedas y evitar bombas y agua'
                    : activeView === 'plain'
                      ? 'Explora la pradera junto a la Casa de Eevee y saluda a las 8 Eeveelutions'
                      : 'Pasea entre flores y rosales, escóndete y juega al escondite con Zorua'}
            </p>
          </div>
        </div>

        <div className="eevee-status-group" aria-live="polite">
          {activeView === 'lagoon' && (
            <button
              type="button"
              className="retro-btn btn-secondary"
              onClick={handleReturnFromLagoon}
            >
              ↑ Volver al bosque
            </button>
          )}

          {activeView === 'plain' && (
            <button
              type="button"
              className="retro-btn btn-secondary"
              onClick={handleReturnFromPlain}
            >
              ↓ Volver al bosque
            </button>
          )}

          {activeView === 'forest' && zoruaModeUi === 'hiding' && (
            <div className="zorua-hiding-hud">
              <span className="stat-pill pill-hiding-game">
                🦊 <strong>¡Encuentra a Zorua escondido!</strong>
              </span>
              <button
                type="button"
                className="retro-btn btn-secondary zorua-surrender-btn"
                onClick={handleSurrenderHideAndSeek}
              >
                Rendirse
              </button>
            </div>
          )}

          <ForestMusicControl isHideAndSeek={activeView === 'forest' && zoruaModeUi === 'hiding'} />

          {activeView === 'forest' && (
            <span className={`stat-pill ${hideStatus.hidden ? 'pill-hidden-ok' : 'pill-visible'}`}>
              {hideStatus.hidden ? '🌿 ' : '👀 '}
              <strong>{hideStatus.label}</strong> · {hideStatus.detail}
            </span>
          )}

          <button
            type="button"
            className={`retro-btn ${isFullscreen ? 'btn-danger' : 'btn-secondary'} eevee-fullscreen-btn`}
            onClick={handleToggleFullscreen}
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
          >
            {isFullscreen ? '✕ Salir' : '⛶ Pantalla completa'}
          </button>
        </div>
      </div>

      {activeView === 'runner' ? (
        <EeveeRunnerGame onBackToForest={handleBackFromRunner} onEarnPesos={onEarnPesos} />
      ) : activeView === 'lagoon' ? (
        <MudkipLagoonZone
          onReturnToForest={handleReturnFromLagoon}
          onOpenLilypadGame={() => setActiveView('lilypad')}
        />
      ) : activeView === 'lilypad' ? (
        <LilypadGame
          onBackToLagoon={() => setActiveView('lagoon')}
          onEarnPesos={onEarnPesos}
        />
      ) : activeView === 'plain' ? (
        <EeveePlainZone onReturnToForest={handleReturnFromPlain} />
      ) : (
        <>
          <div className="eevee-canvas-stage">
            <div className="eevee-canvas-frame">
            <canvas
              ref={canvasRef}
              width={WORLD_WIDTH * WORLD_RENDER_SCALE}
              height={WORLD_HEIGHT * WORLD_RENDER_SCALE}
              className="eevee-forest-canvas"
              onPointerDown={handleCanvasPointerDown}
              aria-label="Claro del bosque de Eevee: usa WASD, flechas o haz clic para moverte; pulsa E o haz clic en Zorua para interactuar"
            />

            {rewardToast && (
              <div className="forest-reward-toast" role="status" aria-live="polite">
                <PokeCoinIcon size={16} />
                <span>{rewardToast}</span>
              </div>
            )}

            {zoruaMenuPos && zoruaModeUi === 'menu' && (
              <div
                className={`zorua-action-menu ${zoruaMenuPos.below ? 'is-below' : ''}`}
                style={{
                  left: `${zoruaMenuPos.leftPct}%`,
                  top: `${zoruaMenuPos.topPct}%`,
                }}
                role="dialog"
                aria-label="Opciones de interacción con Zorua"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <div className="zorua-action-menu-head">
                  <span>Zorua</span>
                  <button
                    type="button"
                    className="zorua-menu-close"
                    onClick={closeZoruaMenu}
                    aria-label="Cerrar menú"
                  >
                    ✕
                  </button>
                </div>
                <div className="zorua-action-menu-buttons">
                  <button
                    type="button"
                    className="retro-btn btn-secondary zorua-menu-btn"
                    onClick={handleChooseTalk}
                  >
                    Hablar
                  </button>
                  <button
                    type="button"
                    className="retro-btn btn-primary zorua-menu-btn"
                    onClick={handleChooseHideAndSeek}
                  >
                    Jugar al escondite
                  </button>
                  <button
                    type="button"
                    className="retro-btn btn-secondary zorua-menu-btn"
                    onClick={handleChooseRunner}
                  >
                    Carrera de saltos
                  </button>
                </div>
              </div>
            )}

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
                {zoruaDialog.text}
              </div>
            )}

            {nearHintText && !zoruaDialog && zoruaModeUi !== 'menu' && (
              <div className="zorua-interact-hint" aria-live="polite">
                {nearHintText === 'roaming' ? (
                  <>
                    Pulsa <kbd>E</kbd> o haz clic en Zorua
                  </>
                ) : (
                  <>
                    Pulsa <kbd>E</kbd> o haz clic aquí
                  </>
                )}
              </div>
            )}
            </div>
          </div>

          <div className="eevee-forest-footer">
            <div className="eevee-controls-hint">
              <span>
                <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> o <strong>Flechas</strong>{' '}
                para caminar
              </span>
              <span>
                <kbd>Espacio</kbd> para agacharte
              </span>
              <span>
                <kbd>E</kbd> / <kbd>Enter</kbd> o <strong>clic en Zorua</strong> para interactuar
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
      )}
    </section>
  );
}
