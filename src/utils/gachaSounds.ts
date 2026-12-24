import type { GachaRarity } from './gachaLogic';

// Utilidades de sonido sintetizado para la apertura de Poké Balls (Web Audio API)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

/** Pop breve y suave al aparecer o caer las Poké Balls. */
export function playPokeballThrow(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  } catch {
    // Ignorar errores si el navegador bloquea el audio
  }
}

/** Clic rítmico breve durante el tambaleo de anticipación de la Poké Ball. */
export function playPokeballWobble(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(115, t + 0.055);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.075);
  } catch {
    // Ignorar fallo de audio
  }
}

/**
 * Sonido clásico de Poké Ball abriéndose estilo anime:
 * pop de apertura + barrido ascendente luminoso + destello cristalino.
 * Añade un acorde brillante y resonante para Legendarios, Ultraentes, Míticos o Shinies.
 */
export function playPokeballOpen(rarity: GachaRarity, isShiny: boolean): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const isEpic =
      isShiny ||
      rarity === 'legendario' ||
      rarity === 'ultraente' ||
      rarity === 'mitico';

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(isEpic ? 0.9 : 0.78, t);
    masterGain.connect(ctx.destination);

    // 1. Pop mecánico rápido de apertura
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'triangle';
    popOsc.frequency.setValueAtTime(420, t);
    popOsc.frequency.exponentialRampToValueAtTime(135, t + 0.075);
    popGain.gain.setValueAtTime(0.001, t);
    popGain.gain.linearRampToValueAtTime(0.26, t + 0.008);
    popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    popOsc.connect(popGain).connect(masterGain);
    popOsc.start(t);
    popOsc.stop(t + 0.095);

    // 2. Barrido luminoso / energía ascendente (bandpass + triangle)
    const sweepDur = isEpic ? 0.32 : 0.24;
    const sweepOsc = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweepOsc.type = 'triangle';
    sweepOsc.frequency.setValueAtTime(340, t + 0.02);
    sweepOsc.frequency.exponentialRampToValueAtTime(isEpic ? 1960 : 1480, t + 0.02 + sweepDur);
    sweepGain.gain.setValueAtTime(0.001, t + 0.02);
    sweepGain.gain.linearRampToValueAtTime(0.18, t + 0.07);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, t + 0.02 + sweepDur);
    sweepOsc.connect(sweepGain).connect(masterGain);
    sweepOsc.start(t + 0.02);
    sweepOsc.stop(t + 0.04 + sweepDur);

    const noiseBuffer = ctx.createBuffer(
      1,
      Math.floor(ctx.sampleRate * sweepDur),
      ctx.sampleRate
    );
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.value = 2.6;
    bandpass.frequency.setValueAtTime(650, t + 0.02);
    bandpass.frequency.exponentialRampToValueAtTime(4200, t + 0.02 + sweepDur);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, t + 0.02);
    noiseGain.gain.linearRampToValueAtTime(0.16, t + 0.07);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.02 + sweepDur);
    noiseSrc.connect(bandpass).connect(noiseGain).connect(masterGain);
    noiseSrc.start(t + 0.02);
    noiseSrc.stop(t + 0.03 + sweepDur);

    // 3. Destello de cristal / brillo agudo
    const shimmerNotes = isEpic
      ? [1046.5, 1318.51, 1567.98, 2093.0, 2637.02, 3135.96]
      : [1318.51, 1760.0, 2349.32];

    shimmerNotes.forEach((freq, idx) => {
      const start = t + 0.1 + idx * (isEpic ? 0.045 : 0.038);
      const dur = isEpic ? 0.55 : 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(isEpic ? 0.13 : 0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain).connect(masterGain);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });

    // 4. Acorde brillante extra y resonante para pulls épicos o Shiny
    if (isEpic) {
      const chordFreqs = [523.25, 659.25, 783.99, 1046.5];
      chordFreqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t + 0.14;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.09, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.72);
        osc.connect(gain).connect(masterGain);
        osc.start(start);
        osc.stop(start + 0.75);
      });
    }
  } catch {
    // Ignorar fallo de audio
  }
}
