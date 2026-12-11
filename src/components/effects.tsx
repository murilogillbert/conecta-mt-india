import * as React from 'react';
import { cn } from '@/lib/utils';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Número que conta de 0 até o valor quando aparece na tela. */
export function CountUp({
  value,
  duration = 1600,
  className,
  format = (n) => n.toLocaleString(),
}: {
  value: number | undefined;
  duration?: number;
  className?: string;
  format?: (n: number) => string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [shown, setShown] = React.useState(0);
  const [reduced] = React.useState(prefersReducedMotion);
  const target = value ?? 0;

  React.useEffect(() => {
    const el = ref.current;
    if (!el || value === undefined || reduced) return;
    let frame = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / duration);
          setShown(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      // Qualquer parte visível já dispara: números cortados na borda da tela não ficam presos em 0.
      { threshold: 0 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, value, duration, reduced]);

  const n = reduced ? target : shown;
  const decimals = Number.isInteger(target) ? 0 : 1;
  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {value === undefined ? '–' : format(Number(n.toFixed(decimals)))}
    </span>
  );
}

/** Ícone sóbrio: traço fino dentro de um círculo com borda dourada. */
export function IconTile({
  icon: Icon,
  className,
  dark = false,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone?: string;
  className?: string;
  dark?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full border',
        dark ? 'border-gold/50 text-gold' : 'border-gold/45 bg-white text-navy-2',
        className,
      )}
    >
      <Icon className="size-5" strokeWidth={1.5} aria-hidden />
    </span>
  );
}
