import { useEffect, useRef, useState } from 'react';

interface LoopMusicControlProps {
  /** Ruta del audio a reproducir en bucle. */
  src: string;
  /** Si es false, pausa la música (ej. al cambiar de vista o terminar la partida). */
  playing?: boolean;
  /** Etiqueta accesible del control. */
  ariaLabel?: string;
}

// Control reutilizable de música en bucle (botón silenciar + slider de volumen)
export function LoopMusicControl({
  src,
  playing = true,
  ariaLabel = 'Control de música',
}: LoopMusicControlProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentSrcRef = useRef<string>('');
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.35);

  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);
  volumeRef.current = volume;
  mutedRef.current = isMuted;

  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = '';
      audioRef.current = null;
      currentSrcRef.current = '';
    };
  }, []);

  // Gestiona cambio de pista y reproducción/pausa sin perder volumen ni mute
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (currentSrcRef.current !== src) {
      currentSrcRef.current = src;
      audio.pause();
      audio.src = src;
      audio.currentTime = 0;
    }

    audio.volume = mutedRef.current ? 0 : volumeRef.current;
    audio.muted = mutedRef.current;

    if (playing) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [src, playing]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  function handleToggleMute() {
    const audio = audioRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && playing && audio && audio.paused) {
      audio.play().catch(() => {});
    }
  }

  function handleVolumeChange(nextVolume: number) {
    setVolume(nextVolume);
    if (nextVolume > 0 && isMuted) {
      setIsMuted(false);
    }
    const audio = audioRef.current;
    if (nextVolume > 0 && playing && audio && audio.paused) {
      audio.play().catch(() => {});
    }
  }

  return (
    <div className="forest-music-control" aria-label={ariaLabel}>
      <button
        type="button"
        className="retro-btn btn-secondary forest-music-btn"
        onClick={handleToggleMute}
        aria-label={isMuted || volume === 0 ? 'Activar música' : 'Silenciar música'}
        title={isMuted || volume === 0 ? 'Activar música' : 'Silenciar música'}
      >
        {isMuted || volume === 0 ? '🔇' : '🔊'}
      </button>
      <input
        type="range"
        className="forest-volume-slider"
        min={0}
        max={1}
        step={0.05}
        value={isMuted ? 0 : volume}
        onChange={(e) => handleVolumeChange(Number(e.target.value))}
        aria-label="Volumen de la música"
      />
    </div>
  );
}

interface ForestMusicControlProps {
  /** Cuando es true (modo escondite con Zorua), suena la pista misteriosa. */
  isHideAndSeek: boolean;
}

const NORMAL_TRACK = '/forest-normal.mp3';
const HIDE_AND_SEEK_TRACK = '/forest-music.mp3';

// Control de música de fondo del claro del bosque (cambio automático en escondite)
export function ForestMusicControl({ isHideAndSeek }: ForestMusicControlProps) {
  return (
    <LoopMusicControl
      src={isHideAndSeek ? HIDE_AND_SEEK_TRACK : NORMAL_TRACK}
      playing
      ariaLabel="Control de música del bosque"
    />
  );
}
