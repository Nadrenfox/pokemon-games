import { useRef, useState } from 'react';

const FRASES = [
  'THE GAME',
  'Gay el que lo lea',
  'Creiste que era Dio pero era... UN BOTON ROJO',
  'Quien lo presione me debe... DOS, PIZZAS',
];

let audioCtx: AudioContext | null = null;

// Sintetiza un "clic" de botón físico con Web Audio (sin archivos externos)
function reproducirClic() {
  try {
    audioCtx ??= new AudioContext();
    const ctx = audioCtx;
    if (ctx.state === 'suspended') void ctx.resume();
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
    for (let i = 0; i < datos.length; i++) datos[i] = (Math.random() * 2 - 1) * (1 - i / datos.length);
    const ruido = ctx.createBufferSource();
    const ganRuido = ctx.createGain();
    ganRuido.gain.value = 0.3;
    ruido.buffer = buffer;
    ruido.connect(ganRuido).connect(ctx.destination);
    ruido.start(t);
  } catch {
    // Si el navegador no soporta audio, se ignora
  }
}

// Botón rojo flotante que suelta frases meme al azar
export function MemeButton() {
  const [frase, setFrase] = useState<string | null>(null);
  const [pulsado, setPulsado] = useState(false);
  const ultimoIndice = useRef(-1);
  const temporizador = useRef<number | undefined>(undefined);

  function handleClick() {
    reproducirClic();
    // Evita repetir la misma frase dos veces seguidas
    let indice = Math.floor(Math.random() * FRASES.length);
    if (indice === ultimoIndice.current) indice = (indice + 1) % FRASES.length;
    ultimoIndice.current = indice;

    setFrase(FRASES[indice]);
    setPulsado(true);
    window.setTimeout(() => setPulsado(false), 150);

    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setFrase(null), 4000);
  }

  return (
    <div className="meme-btn-wrap">
      {frase && (
        <div key={frase + ultimoIndice.current} className="meme-bubble" role="status">
          {frase}
        </div>
      )}
      <button
        type="button"
        className={`meme-btn ${pulsado ? 'is-pressed' : ''}`}
        onClick={handleClick}
        aria-label="Botón rojo de memes"
      >
        <img src="/red-button.svg" alt="" className="meme-btn-img" />
        <span className="meme-btn-label">¡Presiona aquí!</span>
      </button>
    </div>
  );
}
