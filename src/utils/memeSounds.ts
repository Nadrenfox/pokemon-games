// Utilidades de audio para el botón de memes (Web Audio API + cry remoto con fallback)

const URL_CRY_PACHIRISU =
  'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/417.ogg';

let audioCtx: AudioContext | null = null;
let audioExternoActivo: HTMLAudioElement | null = null;
let busActivo: GainNode | null = null;

function obtenerContexto(): AudioContext | null {
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

// Detiene cualquier audio externo o secuencia previa para evitar solapamientos bruscos
export function detenerSonidosActivos() {
  if (audioExternoActivo) {
    audioExternoActivo.pause();
    audioExternoActivo.src = '';
    audioExternoActivo = null;
  }
  if (busActivo && audioCtx) {
    try {
      const ahora = audioCtx.currentTime;
      busActivo.gain.cancelScheduledValues(ahora);
      busActivo.gain.setTargetAtTime(0.0001, ahora, 0.02);
    } catch {
      // Ignorar errores al silenciar nodos ya terminados
    }
    busActivo = null;
  }
}

function crearBusSalida(ctx: AudioContext, volumen = 1): GainNode {
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(volumen, ctx.currentTime);
  bus.connect(ctx.destination);
  busActivo = bus;
  return bus;
}

// Sonido de clic físico mecánico (evento común)
export function reproducirClic() {
  const ctx = obtenerContexto();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;

    // Golpe grave: tono que cae rápido
    const osc = ctx.createOscillator();
    const gan = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.08);
    gan.gain.setValueAtTime(0.25, t);
    gan.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gan).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);

    // Chasquido corto de ruido para el "clac" mecánico
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < datos.length; i++) {
      datos[i] = (Math.random() * 2 - 1) * (1 - i / datos.length);
    }
    const ruido = ctx.createBufferSource();
    const ganRuido = ctx.createGain();
    ganRuido.gain.value = 0.3;
    ruido.buffer = buffer;
    ruido.connect(ganRuido).connect(ctx.destination);
    ruido.start(t);
  } catch {
    // Si el navegador bloquea o no soporta audio, se ignora
  }
}

// Fallback sintetizado tipo ardilla/chatter agudo para Pachirisu
function reproducirArdillaSynth() {
  const ctx = obtenerContexto();
  if (!ctx) return;

  try {
    const bus = crearBusSalida(ctx, 0.85);
    const t = ctx.currentTime;
    const chirridos = [
      { inicio: 0.0, f1: 1150, f2: 1850, dur: 0.07 },
      { inicio: 0.09, f1: 1400, f2: 2200, dur: 0.065 },
      { inicio: 0.18, f1: 1250, f2: 1950, dur: 0.07 },
      { inicio: 0.28, f1: 1500, f2: 2450, dur: 0.09 },
      { inicio: 0.4, f1: 1700, f2: 1200, dur: 0.1 },
    ];

    for (const c of chirridos) {
      const osc = ctx.createOscillator();
      const gan = ctx.createGain();
      osc.type = 'triangle';
      const t0 = t + c.inicio;
      osc.frequency.setValueAtTime(c.f1, t0);
      osc.frequency.exponentialRampToValueAtTime(c.f2, t0 + c.dur * 0.65);
      osc.frequency.exponentialRampToValueAtTime(c.f1 * 0.9, t0 + c.dur);

      gan.gain.setValueAtTime(0.001, t0);
      gan.gain.linearRampToValueAtTime(0.28, t0 + 0.012);
      gan.gain.exponentialRampToValueAtTime(0.001, t0 + c.dur);

      osc.connect(gan).connect(bus);
      osc.start(t0);
      osc.stop(t0 + c.dur + 0.01);
    }
  } catch {
    // Ignorar fallo de audio
  }
}

// Cry oficial de Pachirisu con fallback automático a síntesis Web Audio
export function reproducirPachirisu() {
  detenerSonidosActivos();

  try {
    const audio = new Audio(URL_CRY_PACHIRISU);
    audio.volume = 0.65;

    if (!audio.canPlayType('audio/ogg')) {
      reproducirArdillaSynth();
      return;
    }

    let fallbackLanzado = false;
    const activarFallback = () => {
      if (fallbackLanzado) return;
      fallbackLanzado = true;
      if (audioExternoActivo === audio) audioExternoActivo = null;
      reproducirArdillaSynth();
    };

    audio.addEventListener('error', activarFallback, { once: true });
    audioExternoActivo = audio;

    const promesa = audio.play();
    if (promesa) {
      promesa.catch(() => {
        activarFallback();
      });
    }
  } catch {
    reproducirArdillaSynth();
  }
}

// Arpegio brillante y emocionante para el GIF de Eevee
export function reproducirBrillosEevee() {
  detenerSonidosActivos();
  const ctx = obtenerContexto();
  if (!ctx) return;

  try {
    const bus = crearBusSalida(ctx, 0.9);
    const t = ctx.currentTime;
    // Notas agudas brillantes (Do6, Mi6, Sol6, Si6, Do7, Mi7, Sol7)
    const notas = [1046.5, 1318.5, 1567.98, 1975.53, 2093.0, 2637.02, 3135.96];

    notas.forEach((freq, i) => {
      const inicio = t + i * 0.065;
      const dur = i === notas.length - 1 ? 0.55 : 0.28;

      const osc = ctx.createOscillator();
      const oscBrillo = ctx.createOscillator();
      const gan = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, inicio);

      oscBrillo.type = 'triangle';
      oscBrillo.frequency.setValueAtTime(freq * 2, inicio);

      gan.gain.setValueAtTime(0.001, inicio);
      gan.gain.linearRampToValueAtTime(0.18, inicio + 0.015);
      gan.gain.exponentialRampToValueAtTime(0.001, inicio + dur);

      const ganBrillo = ctx.createGain();
      ganBrillo.gain.value = 0.22;

      osc.connect(gan);
      oscBrillo.connect(ganBrillo).connect(gan);
      gan.connect(bus);

      osc.start(inicio);
      oscBrillo.start(inicio);
      osc.stop(inicio + dur + 0.02);
      oscBrillo.stop(inicio + dur + 0.02);
    });
  } catch {
    // Ignorar fallo de audio
  }
}

// Ritmo funky (~2.25s) con kick, snare, hi-hat y bajo sintetizados para Snorlax
export function reproducirRitmoSnorlax() {
  detenerSonidosActivos();
  const ctx = obtenerContexto();
  if (!ctx) return;

  try {
    const bus = crearBusSalida(ctx, 0.85);
    const t = ctx.currentTime;
    const paso = 0.135; // ~111 BPM en semicorcheas (16 pasos = 2.16s)

    // Buffer reutilizable de ruido blanco para snare y hi-hat
    const bufferRuido = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate);
    const datos = bufferRuido.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;

    const dispararKick = (tiempo: number) => {
      const osc = ctx.createOscillator();
      const gan = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, tiempo);
      osc.frequency.exponentialRampToValueAtTime(42, tiempo + 0.12);
      gan.gain.setValueAtTime(0.55, tiempo);
      gan.gain.exponentialRampToValueAtTime(0.001, tiempo + 0.18);
      osc.connect(gan).connect(bus);
      osc.start(tiempo);
      osc.stop(tiempo + 0.19);
    };

    const dispararSnare = (tiempo: number) => {
      const ruido = ctx.createBufferSource();
      ruido.buffer = bufferRuido;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'highpass';
      filtro.frequency.value = 1100;
      const gan = ctx.createGain();
      gan.gain.setValueAtTime(0.32, tiempo);
      gan.gain.exponentialRampToValueAtTime(0.001, tiempo + 0.13);
      ruido.connect(filtro).connect(gan).connect(bus);
      ruido.start(tiempo);
      ruido.stop(tiempo + 0.14);

      const cuerpo = ctx.createOscillator();
      const ganCuerpo = ctx.createGain();
      cuerpo.type = 'triangle';
      cuerpo.frequency.setValueAtTime(210, tiempo);
      cuerpo.frequency.exponentialRampToValueAtTime(110, tiempo + 0.06);
      ganCuerpo.gain.setValueAtTime(0.24, tiempo);
      ganCuerpo.gain.exponentialRampToValueAtTime(0.001, tiempo + 0.08);
      cuerpo.connect(ganCuerpo).connect(bus);
      cuerpo.start(tiempo);
      cuerpo.stop(tiempo + 0.09);
    };

    const dispararHiHat = (tiempo: number, acento: boolean) => {
      const ruido = ctx.createBufferSource();
      ruido.buffer = bufferRuido;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'highpass';
      filtro.frequency.value = 6500;
      const gan = ctx.createGain();
      gan.gain.setValueAtTime(acento ? 0.14 : 0.08, tiempo);
      gan.gain.exponentialRampToValueAtTime(0.001, tiempo + 0.045);
      ruido.connect(filtro).connect(gan).connect(bus);
      ruido.start(tiempo);
      ruido.stop(tiempo + 0.05);
    };

    const dispararBajo = (tiempo: number, freq: number, dur: number) => {
      const osc = ctx.createOscillator();
      const filtro = ctx.createBiquadFilter();
      const gan = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, tiempo);
      filtro.type = 'lowpass';
      filtro.frequency.setValueAtTime(750, tiempo);
      filtro.frequency.exponentialRampToValueAtTime(240, tiempo + dur);
      gan.gain.setValueAtTime(0.26, tiempo);
      gan.gain.exponentialRampToValueAtTime(0.001, tiempo + dur);
      osc.connect(filtro).connect(gan).connect(bus);
      osc.start(tiempo);
      osc.stop(tiempo + dur + 0.01);
    };

    // Línea de bajo funky en Mi menor (Hz por paso de semicorchea, null = silencio)
    const lineaBajo: (number | null)[] = [
      82.41, null, 82.41, 98.0,
      null, 110.0, 98.0, null,
      82.41, null, 123.47, null,
      110.0, 98.0, 73.42, 82.41,
    ];

    for (let i = 0; i < 16; i++) {
      const ti = t + i * paso;
      if (i === 0 || i === 6 || i === 8 || i === 10) dispararKick(ti);
      if (i === 4 || i === 12 || i === 15) dispararSnare(ti);
      if (i % 2 === 0 || i === 7 || i === 11) dispararHiHat(ti, i % 4 === 2);

      const nota = lineaBajo[i];
      if (nota !== null) dispararBajo(ti, nota, paso * 1.45);
    }
  } catch {
    // Ignorar fallo de audio
  }
}

// Sonido corto de clic + chime mágico para cambio de color (evento súper raro)
export function reproducirCambioColor() {
  detenerSonidosActivos();
  reproducirClic();
  const ctx = obtenerContexto();
  if (!ctx) return;

  try {
    const t = ctx.currentTime + 0.03;
    const tonos = [587.33, 880, 1174.66]; // Re5, La5, Re6
    tonos.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gan = ctx.createGain();
      const inicio = t + idx * 0.055;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, inicio);
      gan.gain.setValueAtTime(0.001, inicio);
      gan.gain.linearRampToValueAtTime(0.2, inicio + 0.012);
      gan.gain.exponentialRampToValueAtTime(0.001, inicio + 0.25);
      osc.connect(gan).connect(ctx.destination);
      osc.start(inicio);
      osc.stop(inicio + 0.26);
    });
  } catch {
    // Ignorar fallo de audio
  }
}

// Explosión grave sintetizada (ruido filtrado + sub-drop) para el evento legendario
export function reproducirExplosion() {
  detenerSonidosActivos();
  const ctx = obtenerContexto();
  if (!ctx) return;

  try {
    const bus = crearBusSalida(ctx, 1);
    const t = ctx.currentTime;

    // 1. Sub-drop grave de impacto
    const sub = ctx.createOscillator();
    const ganSub = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 0.75);
    ganSub.gain.setValueAtTime(0.75, t);
    ganSub.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    sub.connect(ganSub).connect(bus);
    sub.start(t);
    sub.stop(t + 0.82);

    // 2. Cuerpo de explosión con ruido blanco filtrado en graves/medios
    const durRuido = 1.15;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * durRuido), ctx.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < datos.length; i++) {
      datos[i] = Math.random() * 2 - 1;
    }

    const ruido = ctx.createBufferSource();
    ruido.buffer = buffer;

    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(1100, t);
    filtro.frequency.exponentialRampToValueAtTime(95, t + 1.0);

    const ganRuido = ctx.createGain();
    ganRuido.gain.setValueAtTime(0.85, t);
    ganRuido.gain.exponentialRampToValueAtTime(0.001, t + durRuido);

    ruido.connect(filtro).connect(ganRuido).connect(bus);
    ruido.start(t);
    ruido.stop(t + durRuido + 0.02);
  } catch {
    // Ignorar fallo de audio
  }
}

// Sonido cómico de mordiscos "ñom ñom ñom" para el GIF de Eevee comiendo
export function reproducirComiendoNom() {
  detenerSonidosActivos();
  const ctx = obtenerContexto();
  if (!ctx) return;

  try {
    const bus = crearBusSalida(ctx, 0.9);
    const t = ctx.currentTime;
    const bufferRuido = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
    const datos = bufferRuido.getChannelData(0);
    for (let i = 0; i < datos.length; i++) {
      datos[i] = (Math.random() * 2 - 1) * (1 - i / datos.length);
    }

    // Tres mordiscos rítmicos ("ñom, ñom, ñom")
    [0, 0.28, 0.56, 0.86].forEach((offset, idx) => {
      const ti = t + offset;
      const osc = ctx.createOscillator();
      const gan = ctx.createGain();
      osc.type = 'triangle';
      const base = idx % 2 === 0 ? 310 : 350;
      osc.frequency.setValueAtTime(base, ti);
      osc.frequency.exponentialRampToValueAtTime(140, ti + 0.14);
      gan.gain.setValueAtTime(0.001, ti);
      gan.gain.linearRampToValueAtTime(0.32, ti + 0.025);
      gan.gain.exponentialRampToValueAtTime(0.001, ti + 0.17);
      osc.connect(gan).connect(bus);
      osc.start(ti);
      osc.stop(ti + 0.18);

      // Crujido suave en cada mordisco
      const ruido = ctx.createBufferSource();
      ruido.buffer = bufferRuido;
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.setValueAtTime(950, ti);
      filtro.Q.value = 1.6;
      const ganRuido = ctx.createGain();
      ganRuido.gain.setValueAtTime(0.18, ti);
      ganRuido.gain.exponentialRampToValueAtTime(0.001, ti + 0.075);
      ruido.connect(filtro).connect(ganRuido).connect(bus);
      ruido.start(ti);
    });
  } catch {
    // Ignorar fallo de audio
  }
}

// Melodía suave de cajita musical / canción de cuna para el GIF legendario de Eevee
export function reproducirCunaEevee() {
  detenerSonidosActivos();
  const ctx = obtenerContexto();
  if (!ctx) return;

  try {
    const bus = crearBusSalida(ctx, 0.8);
    const t = ctx.currentTime;
    // Secuencia tierna y tranquila en Do mayor (Hz, inicio s, duración s)
    const notas: [number, number, number][] = [
      [523.25, 0.0, 0.55], // Do5
      [659.25, 0.45, 0.55], // Mi5
      [783.99, 0.9, 0.8], // Sol5
      [659.25, 1.55, 0.5], // Mi5
      [698.46, 2.0, 0.55], // Fa5
      [587.33, 2.45, 0.55], // Re5
      [523.25, 2.9, 1.15], // Do5
    ];

    for (const [freq, offset, dur] of notas) {
      const ti = t + offset;
      const osc = ctx.createOscillator();
      const armonico = ctx.createOscillator();
      const gan = ctx.createGain();
      const ganArm = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ti);
      armonico.type = 'sine';
      armonico.frequency.setValueAtTime(freq * 2, ti);
      ganArm.gain.value = 0.16;

      gan.gain.setValueAtTime(0.001, ti);
      gan.gain.linearRampToValueAtTime(0.22, ti + 0.02);
      gan.gain.exponentialRampToValueAtTime(0.001, ti + dur);

      osc.connect(gan);
      armonico.connect(ganArm).connect(gan);
      gan.connect(bus);

      osc.start(ti);
      armonico.start(ti);
      osc.stop(ti + dur + 0.03);
      armonico.stop(ti + dur + 0.03);
    }
  } catch {
    // Ignorar fallo de audio
  }
}
