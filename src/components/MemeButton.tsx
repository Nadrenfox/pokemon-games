import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  detenerSonidosActivos,
  reproducirBrillosEevee,
  reproducirCambioColor,
  reproducirClic,
  reproducirComiendoNom,
  reproducirCunaEevee,
  reproducirExplosion,
  reproducirPachirisu,
  reproducirRitmoSnorlax,
} from '../utils/memeSounds';

const FRASES = [
  'THE GAME',
  'Gay el que lo lea',
  'Creiste que era Dio pero era... UN BOTON ROJO',
  'Quien lo presione me debe... DOS, PIZZAS',
] as const;

interface EventoGif {
  url: string;
  alt: string;
  sonido: () => void;
}

const EVENTOS_GIF: EventoGif[] = [
  {
    url: 'https://media1.tenor.com/m/7U8AETUgHVoAAAAC/pachirisu-squirrel.gif',
    alt: 'Pachirisu animado',
    sonido: reproducirPachirisu,
  },
  {
    url: 'https://media1.tenor.com/m/WF9ahkVEZZUAAAAC/eevee-eevee-wow.gif',
    alt: 'Eevee emocionado',
    sonido: reproducirBrillosEevee,
  },
  {
    url: 'https://media.tenor.com/-Uz6xHwMa4gAAAAi/snorlax-snorlax-pokemon.gif',
    alt: 'Snorlax bailando con ritmo',
    sonido: reproducirRitmoSnorlax,
  },
];

type ColorBoton = 'rojo' | 'azul' | 'rosa';
type EstadoBoton = 'activo' | 'explotando' | 'explotado';

interface PaletaColor {
  nombre: string;
  lateral: string;
  tapa: string;
  brillo: string;
  etiqueta: string;
}

const PALETAS_COLOR: Record<ColorBoton, PaletaColor> = {
  rojo: {
    nombre: 'Rojo',
    lateral: '#a50f0f',
    tapa: '#e11d1d',
    brillo: '#ff7a7a',
    etiqueta: '#c81414',
  },
  azul: {
    nombre: 'Azul',
    lateral: '#1e40af',
    tapa: '#2563eb',
    brillo: '#93c5fd',
    etiqueta: '#1d4ed8',
  },
  rosa: {
    nombre: 'Rosa',
    lateral: '#be185d',
    tapa: '#ec4899',
    brillo: '#fbcfe8',
    etiqueta: '#db2777',
  },
};

type ContenidoSinId =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'gif'; url: string; alt: string }
  | { tipo: 'video'; url: string; alt: string };

type ContenidoGlobo = ContenidoSinId & { id: number };

interface ParticulaExplosion {
  tx: string;
  ty: string;
  tam: number;
  color: string;
  retraso: string;
  humo?: boolean;
}

const PARTICULAS_EXPLOSION: ParticulaExplosion[] = [
  { tx: '-58px', ty: '-72px', tam: 14, color: '#fde047', retraso: '0ms' },
  { tx: '54px', ty: '-82px', tam: 12, color: '#f97316', retraso: '20ms' },
  { tx: '-82px', ty: '-18px', tam: 15, color: '#ef4444', retraso: '15ms' },
  { tx: '86px', ty: '-28px', tam: 13, color: '#facc15', retraso: '25ms' },
  { tx: '8px', ty: '-96px', tam: 16, color: '#fb923c', retraso: '10ms' },
  { tx: '-34px', ty: '-92px', tam: 10, color: '#fef08a', retraso: '30ms' },
  { tx: '68px', ty: '24px', tam: 12, color: '#ef4444', retraso: '20ms' },
  { tx: '-46px', ty: '34px', tam: 11, color: '#f97316', retraso: '35ms' },
  { tx: '-40px', ty: '-48px', tam: 26, color: '#57534e', retraso: '45ms', humo: true },
  { tx: '42px', ty: '-54px', tam: 28, color: '#44403c', retraso: '60ms', humo: true },
  { tx: '4px', ty: '-68px', tam: 30, color: '#78716c', retraso: '50ms', humo: true },
];

// Botón flotante de memes con eventos aleatorios por probabilidad
export function MemeButton() {
  const [globo, setGlobo] = useState<ContenidoGlobo | null>(null);
  const [pulsado, setPulsado] = useState(false);
  const [color, setColor] = useState<ColorBoton>('rojo');
  const [estado, setEstado] = useState<EstadoBoton>('activo');

  const ultimoIndiceFrase = useRef(-1);
  const contadorGlobo = useRef(0);
  const tempGlobo = useRef<number | undefined>(undefined);
  const tempPulsado = useRef<number | undefined>(undefined);
  const tempExplosion = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      window.clearTimeout(tempGlobo.current);
      window.clearTimeout(tempPulsado.current);
      window.clearTimeout(tempExplosion.current);
      detenerSonidosActivos();
    };
  }, []);

  if (estado === 'explotado') {
    return null;
  }

  function mostrarGlobo(contenido: ContenidoSinId, duracionMs: number) {
    contadorGlobo.current += 1;
    setGlobo({ ...contenido, id: contadorGlobo.current });
    window.clearTimeout(tempGlobo.current);
    tempGlobo.current = window.setTimeout(() => setGlobo(null), duracionMs);
  }

  function handleClick() {
    if (estado !== 'activo') return;

    const roll = Math.random();

    if (roll >= 0.95) {
      // Legendario (5%): 50% explosión, 50% GIF Eevee con canción de cuna
      if (Math.random() < 0.5) {
        window.clearTimeout(tempGlobo.current);
        window.clearTimeout(tempPulsado.current);
        setGlobo(null);
        setPulsado(false);
        setEstado('explotando');
        reproducirExplosion();

        tempExplosion.current = window.setTimeout(() => {
          setEstado('explotado');
        }, 1150);
        return;
      }

      setPulsado(true);
      window.clearTimeout(tempPulsado.current);
      tempPulsado.current = window.setTimeout(() => setPulsado(false), 150);
      reproducirCunaEevee();
      mostrarGlobo(
        {
          tipo: 'gif',
          url: 'https://media1.tenor.com/m/ozaAjiJCrqUAAAAd/eevee-pok%C3%A9mon-eevee.gif',
          alt: 'Eevee legendario',
        },
        4800
      );
      return;
    }

    setPulsado(true);
    window.clearTimeout(tempPulsado.current);
    tempPulsado.current = window.setTimeout(() => setPulsado(false), 150);

    if (roll < 0.5) {
      // Común (50%): frase meme sin repetir la anterior + clic mecánico
      detenerSonidosActivos();
      reproducirClic();
      let indice = Math.floor(Math.random() * FRASES.length);
      if (indice === ultimoIndiceFrase.current) indice = (indice + 1) % FRASES.length;
      ultimoIndiceFrase.current = indice;

      mostrarGlobo({ tipo: 'texto', texto: FRASES[indice] }, 4000);
    } else if (roll < 0.85) {
      // Raro (35%): GIF aleatorio en el globo + sonido temático
      const gif = EVENTOS_GIF[Math.floor(Math.random() * EVENTOS_GIF.length)];
      gif.sonido();
      mostrarGlobo({ tipo: 'gif', url: gif.url, alt: gif.alt }, 4800);
    } else {
      // Súper raro (10%): cambio de color, video de Zoruas o GIF de Eevee comiendo
      const subRoll = Math.random();
      if (subRoll < 1 / 3) {
        const otrosColores = (Object.keys(PALETAS_COLOR) as ColorBoton[]).filter((c) => c !== color);
        const nuevoColor = otrosColores[Math.floor(Math.random() * otrosColores.length)];
        setColor(nuevoColor);
        reproducirCambioColor();
        mostrarGlobo(
          { tipo: 'texto', texto: `¡Color súper raro: ${PALETAS_COLOR[nuevoColor].nombre}!` },
          3200
        );
      } else if (subRoll < 2 / 3) {
        detenerSonidosActivos();
        mostrarGlobo(
          { tipo: 'video', url: '/zoruas.mp4', alt: 'Zoruas bailando' },
          15000
        );
      } else {
        reproducirComiendoNom();
        mostrarGlobo(
          {
            tipo: 'gif',
            url: 'https://media.tenor.com/6GacDS5R1BwAAAAj/eevee-pokemon.gif',
            alt: 'Eevee comiendo ñom ñom ñom',
          },
          4800
        );
      }
    }
  }

  const paleta = PALETAS_COLOR[color];

  return (
    <div className="meme-btn-wrap">
      {estado === 'explotando' ? (
        <div className="meme-explosion" role="status" aria-label="¡El botón explotó!">
          <span className="meme-boom-flash" />
          <span className="meme-boom-ring" />
          <span className="meme-boom-core" />
          {PARTICULAS_EXPLOSION.map((p, idx) => (
            <span
              key={idx}
              className={`meme-boom-particle ${p.humo ? 'is-smoke' : ''}`}
              style={
                {
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--tam': `${p.tam}px`,
                  '--color': p.color,
                  '--retraso': p.retraso,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : (
        <>
          {globo && (
            <div
              key={globo.id}
              className={`meme-bubble ${
                globo.tipo === 'gif'
                  ? 'meme-bubble--gif'
                  : globo.tipo === 'video'
                    ? 'meme-bubble--video'
                    : ''
              }`}
              role="status"
            >
              {globo.tipo === 'texto' ? (
                globo.texto
              ) : globo.tipo === 'gif' ? (
                <img src={globo.url} alt={globo.alt} className="meme-bubble-gif-img" />
              ) : (
                <div className="meme-bubble-video-crop">
                  <video
                    src={globo.url}
                    aria-label={globo.alt}
                    className="meme-bubble-video"
                    autoPlay
                    playsInline
                    onEnded={() => {
                      window.clearTimeout(tempGlobo.current);
                      setGlobo(null);
                    }}
                  />
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            className={`meme-btn ${pulsado ? 'is-pressed' : ''}`}
            onClick={handleClick}
            aria-label={`Botón ${paleta.nombre.toLowerCase()} de memes`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 120 100"
              className="meme-btn-img"
              aria-hidden="true"
            >
              {/* Base metálica */}
              <ellipse cx="60" cy="78" rx="54" ry="18" fill="#2b2b2b" />
              <ellipse cx="60" cy="72" rx="54" ry="18" fill="#6b6b6b" />
              <ellipse cx="60" cy="70" rx="46" ry="14" fill="#3a3a3a" />
              {/* Cuerpo del botón */}
              <path
                d="M22 66 V42 A38 16 0 0 1 98 42 V66 A38 14 0 0 1 22 66 Z"
                fill={paleta.lateral}
              />
              <ellipse cx="60" cy="42" rx="38" ry="16" fill={paleta.tapa} />
              {/* Brillo */}
              <ellipse cx="48" cy="37" rx="16" ry="5" fill={paleta.brillo} opacity="0.8" />
            </svg>
            <span className="meme-btn-label" style={{ backgroundColor: paleta.etiqueta }}>
              ¡Presiona aquí!
            </span>
          </button>
        </>
      )}
    </div>
  );
}
