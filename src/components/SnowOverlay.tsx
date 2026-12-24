import { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftPhase: number;
  driftSpeed: number;
  driftAmp: number;
  alpha: number;
}

interface SnowOverlayProps {
  enabled: boolean;
  theme?: 'dark' | 'light';
}

// Efecto de nevada suave a pantalla completa sin bloquear clics
export function SnowOverlay({ enabled, theme = 'dark' }: SnowOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef<'dark' | 'light'>(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (!enabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = Math.floor(width * dpr);
      canvas!.height = Math.floor(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();

    // Cantidad moderada de copos según el tamaño de pantalla para mantener 60fps fluidos
    const flakeCount = Math.min(95, Math.max(40, Math.floor((width * height) / 14000)));
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 2.8,
      speedY: 18 + Math.random() * 34,
      driftPhase: Math.random() * Math.PI * 2,
      driftSpeed: 0.6 + Math.random() * 0.9,
      driftAmp: 12 + Math.random() * 18,
      alpha: 0.45 + Math.random() * 0.45,
    }));

    let prevTime = performance.now();

    function frame(now: number) {
      const dt = Math.min(0.05, Math.max(0, (now - prevTime) / 1000));
      prevTime = now;

      ctx!.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.y += f.speedY * dt;
        f.driftPhase += f.driftSpeed * dt;
        const drawX = f.x + Math.sin(f.driftPhase) * f.driftAmp;

        if (f.y - f.r > height) {
          f.y = -f.r - Math.random() * 20;
          f.x = Math.random() * width;
        }

        if (themeRef.current === 'dark') {
          // En modo oscuro los copos brillan blanco puro con un halo celeste tenue
          ctx!.globalAlpha = Math.min(1, f.alpha + 0.14);
          ctx!.fillStyle = 'rgba(186, 230, 253, 0.35)';
          ctx!.beginPath();
          ctx!.arc(drawX, f.y, f.r + 0.9, 0, Math.PI * 2);
          ctx!.fill();

          ctx!.fillStyle = '#ffffff';
          ctx!.beginPath();
          ctx!.arc(drawX, f.y, f.r, 0, Math.PI * 2);
          ctx!.fill();
        } else {
          // Borde celeste muy suave para que también se vea sobre el fondo claro de la página
          ctx!.globalAlpha = f.alpha;
          ctx!.fillStyle = '#bae6fd';
          ctx!.beginPath();
          ctx!.arc(drawX, f.y, f.r + 0.8, 0, Math.PI * 2);
          ctx!.fill();

          ctx!.fillStyle = '#ffffff';
          ctx!.beginPath();
          ctx!.arc(drawX, f.y, f.r, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      ctx!.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    }

    window.addEventListener('resize', resize);
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return <canvas ref={canvasRef} className="snow-overlay" aria-hidden="true" />;
}
