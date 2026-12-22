// Efectos de celebración: confeti en canvas + fanfarria de victoria

const COLORES = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#f97316', '#ffffff'];

interface Particula {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ancho: number;
  alto: number;
  rot: number;
  vrot: number;
  color: string;
}

// Lanza confeti a pantalla completa durante unos segundos (sin dependencias)
export function lanzarConfeti(duracionMs = 4000) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();

  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  // Dos cañones desde las esquinas inferiores + lluvia desde arriba
  const crear = (x: number, y: number, angulo: number, fuerza: number): Particula => ({
    x,
    y,
    vx: Math.cos(angulo) * fuerza,
    vy: Math.sin(angulo) * fuerza,
    ancho: 6 + Math.random() * 6,
    alto: 8 + Math.random() * 8,
    rot: Math.random() * Math.PI,
    vrot: (Math.random() - 0.5) * 0.3,
    color: COLORES[Math.floor(Math.random() * COLORES.length)],
  });

  const particulas: Particula[] = [];
  for (let i = 0; i < 90; i++) {
    particulas.push(crear(0, h, -Math.PI / 3 + (Math.random() - 0.5) * 0.6, 12 + Math.random() * 10));
    particulas.push(crear(w, h, (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 0.6, 12 + Math.random() * 10));
  }
  for (let i = 0; i < 80; i++) {
    particulas.push(crear(Math.random() * w, -20 - Math.random() * h * 0.5, Math.PI / 2, 2 + Math.random() * 3));
  }

  const inicio = performance.now();
  const frame = (ahora: number) => {
    const transcurrido = ahora - inicio;
    ctx.clearRect(0, 0, w, h);
    // Desvanecer en el último segundo
    ctx.globalAlpha = Math.min(1, Math.max(0, (duracionMs - transcurrido) / 1000));

    for (const p of particulas) {
      p.vy += 0.25; // gravedad
      p.vx *= 0.99; // resistencia del aire
      p.vy = Math.min(p.vy, 6);
      p.x += p.vx + Math.sin((ahora + p.rot * 1000) / 300) * 0.6;
      p.y += p.vy;
      p.rot += p.vrot;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.rot * 2)); // efecto de giro 3D
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.ancho / 2, -p.alto / 2, p.ancho, p.alto);
      ctx.restore();
    }

    if (transcurrido < duracionMs) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

let audioCtx: AudioContext | null = null;

// Fanfarria original sintetizada (estilo épico de RPG, ~3.5 s)
function fanfarriaSintetizada() {
  audioCtx ??= new AudioContext();
  const ctx = audioCtx;
  if (ctx.state === 'suspended') void ctx.resume();
  const t0 = ctx.currentTime + 0.05;

  // [frecuencias del acorde/nota, inicio (s), duración (s)]
  const notas: [number[], number, number][] = [
    [[392.0], 0.0, 0.12], // Sol4
    [[523.25], 0.13, 0.12], // Do5
    [[659.25], 0.26, 0.12], // Mi5
    [[783.99, 523.25], 0.39, 0.55], // Sol5 + Do5
    [[698.46, 440.0], 1.0, 0.18], // Fa5 + La4
    [[783.99, 493.88], 1.2, 0.18], // Sol5 + Si4
    [[880.0, 587.33], 1.4, 0.45], // La5 + Re5
    [[783.99, 523.25], 1.9, 0.14], // Sol5
    [[880.0, 587.33], 2.06, 0.14], // La5
    [[1046.5, 659.25, 523.25, 392.0], 2.22, 1.3], // Acorde final de Do mayor
  ];

  for (const [freqs, inicio, dur] of notas) {
    for (const f of freqs) {
      for (const tipo of ['square', 'triangle'] as OscillatorType[]) {
        const osc = ctx.createOscillator();
        const gan = ctx.createGain();
        osc.type = tipo;
        osc.frequency.value = f;
        const t = t0 + inicio;
        const vol = (tipo === 'square' ? 0.05 : 0.08) / Math.sqrt(freqs.length);
        gan.gain.setValueAtTime(0, t);
        gan.gain.linearRampToValueAtTime(vol, t + 0.015);
        gan.gain.setValueAtTime(vol, t + dur * 0.7);
        gan.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gan).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.02);
      }
    }
  }
}

// Intenta reproducir /victory.mp3 (primeros 4 s); si no existe, usa la fanfarria sintetizada
export function reproducirFanfarria(maxSegundos = 4) {
  try {
    const audio = new Audio('/victory.mp3');
    audio.volume = 0.7;
    let usadoRespaldo = false;
    const respaldo = () => {
      if (usadoRespaldo) return;
      usadoRespaldo = true;
      fanfarriaSintetizada();
    };
    audio.addEventListener('error', respaldo, { once: true });
    audio.play().then(
      () => {
        window.setTimeout(() => {
          audio.pause();
          audio.currentTime = 0;
        }, maxSegundos * 1000);
      },
      respaldo
    );
  } catch {
    // Audio no soportado: se ignora
  }
}
