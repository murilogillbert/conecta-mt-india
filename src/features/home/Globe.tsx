import * as React from 'react';
import createGlobe from 'cobe';

// Coordenadas reais [latitude, longitude]
export const PLACES = {
  cuiaba: [-15.601, -56.097],
  caceres: [-16.071, -57.679],
  mumbai: [19.076, 72.878],
  delhi: [28.614, 77.209],
} as const;

const GOLD: [number, number, number] = [0.79, 0.64, 0.15];
const SAFFRON: [number, number, number] = [0.85, 0.45, 0.1];

/** Ângulo de rotação (phi) que coloca a longitude no centro do globo, na convenção do COBE. */
function phiFor(lng: number) {
  return Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2);
}

/**
 * Globo de pontos com o mapa real (COBE, WebGL, ~5 KB).
 * Gira devagar entre Mato Grosso e a Índia e desenha o arco Cáceres → Mumbai.
 * Para quando sai da tela; com "menos movimento", fica parado sobre o Atlântico.
 */
export default function Globe({ className }: { className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let size = canvas.offsetWidth;

    const from = phiFor(PLACES.caceres[1]);
    const to = phiFor(PLACES.mumbai[1]);
    // Começa centrado no meio do caminho (Atlântico/África): os dois países aparecem nas bordas.
    const mid = (from + to) / 2;
    let phi = reduced ? mid : from;
    let progress = reduced ? 1 : 0;

    const globe = createGlobe(canvas, {
      devicePixelRatio: dpr,
      width: size * dpr,
      height: size * dpr,
      phi,
      theta: 0.18,
      dark: 1,
      diffuse: 1.15,
      mapSamples: 18000,
      mapBrightness: 5.5,
      mapBaseBrightness: 0.04,
      baseColor: [0.11, 0.2, 0.34],
      markerColor: GOLD,
      glowColor: [0.16, 0.27, 0.45],
      markerElevation: 0.02,
      arcColor: GOLD,
      arcWidth: 0.6,
      arcHeight: 0.35,
      markers: [
        { location: [...PLACES.cuiaba], size: 0.045, color: GOLD },
        { location: [...PLACES.caceres], size: 0.06, color: GOLD },
        { location: [...PLACES.mumbai], size: 0.06, color: SAFFRON },
        { location: [...PLACES.delhi], size: 0.045, color: SAFFRON },
      ],
      arcs: [{ from: [...PLACES.caceres], to: [...PLACES.mumbai], progress }],
    });
    setReady(true);

    let frame = 0;
    let visible = true;
    let t = 0;
    const loop = () => {
      if (visible && !reduced) {
        t += 1 / 60;
        // vai e volta entre MT e Índia em ~28 s; o arco se desenha nos primeiros segundos
        const k = (1 - Math.cos((t / 28) * Math.PI * 2)) / 2;
        phi = from + (to - from) * k;
        progress = Math.min(1, t / 4);
        globe.update({ phi, arcs: [{ from: [...PLACES.caceres], to: [...PLACES.mumbai], progress }] });
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    const ro = new ResizeObserver(() => {
      size = canvas.offsetWidth;
      globe.update({ width: size * dpr, height: size * dpr });
    });
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      globe.destroy();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={className}
      style={{ width: '100%', aspectRatio: '1', opacity: ready ? 1 : 0, transition: 'opacity 1.2s ease' }}
    />
  );
}
