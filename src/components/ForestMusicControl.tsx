import { useEffect, useRef, useState } from 'react';

interface ForestMusicControlProps {
  /** Cuando es true (modo escondite con Zorua), suena la pista misteriosa. */
  isHideAndSeek: boolean;
}

const NORMAL_TRACK = '/forest-normal.mp3';
const HIDE_AND_SEEK_TRACK = '/forest-music.mp3';

// Control de música de fondo del claro del bosque (cambio de pista + silenciar + volumen)
export function ForestMusicControl({ isHideAndSeek }: ForestMusicControlProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackRef = useRef<string>('');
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
      currentTrackRef.current = '';
    };
  }, []);

  // Cambia entre la pista normal y la del escondite sin perder mute ni volumen
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const nextTrack = isHideAndSeek ? HIDE_AND_SEEK_TRACK : NORMAL_TRACK;
    if (currentTrackRef.current === nextTrack) return;

    currentTrackRef.current = nextTrack;
    audio.pause();
    audio.src = nextTrack;
    audio.currentTime = 0;
    audio.volume = mutedRef.current ? 0 : volumeRef.current;
    audio.muted = mutedRef.current;
    audio.play().catch(() => {});
  }, [isHideAndSeek]);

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
    if (!nextMuted && audio && audio.paused) {
      audio.play().catch(() => {});
    }
  }

  function handleVolumeChange(nextVolume: number) {
    setVolume(nextVolume);
    if (nextVolume > 0 && isMuted) {
      setIsMuted(false);
    }
    const audio = audioRef.current;
    if (nextVolume > 0 && audio && audio.paused) {
      audio.play().catch(() => {});
    }
  }

  return (
    <div className="forest-music-control" aria-label="Control de música del bosque">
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
