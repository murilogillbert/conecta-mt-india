import * as React from 'react';
import { cn } from '@/lib/utils';

/** Bolhas coloridas flutuando atrás do conteúdo. Decorativo: aria-hidden e sem eventos. */
export function BubbleBackground({ className, intense = false }: { className?: string; intense?: boolean }) {
  const o = intense ? 0.55 : 0.28;
  const bubbles = [
    { c: 'var(--brand-green)', s: 'w-[46vw] h-[46vw] max-w-[620px] max-h-[620px]', p: '-top-[12%] -left-[10%]', d: '0s' },
    { c: 'var(--brand-blue)', s: 'w-[40vw] h-[40vw] max-w-[560px] max-h-[560px]', p: 'top-[30%] -right-[12%]', d: '-6s' },
    { c: 'var(--brand-yellow)', s: 'w-[30vw] h-[30vw] max-w-[420px] max-h-[420px]', p: 'top-[55%] left-[8%]', d: '-11s' },
    { c: 'var(--brand-orange)', s: 'w-[34vw] h-[34vw] max-w-[480px] max-h-[480px]', p: '-bottom-[10%] right-[18%]', d: '-16s' },
  ];
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {bubbles.map((b) => (
        <span
          key={b.p}
          className={cn('bubble', b.s, b.p)}
          style={{
            background: `radial-gradient(circle at 35% 35%, color-mix(in srgb, ${b.c} ${o * 100}%, transparent), transparent 68%)`,
            animationDelay: b.d,
          }}
        />
      ))}
    </div>
  );
}

/** Pequenas bolhas que sobem (usadas no hero e nos destaques). */
export function FloatingDots({ count = 14 }: { count?: number }) {
  const dots = React.useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        top: `${(i * 53) % 90}%`,
        size: 6 + ((i * 7) % 18),
        delay: `${-(i % 7)}s`,
        dur: `${5 + (i % 5)}s`,
        color: ['#F5C400', '#FF8C1A', '#ffffff', '#3ddc84'][i % 4],
      })),
    [count],
  );
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {dots.map((d, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-float"
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            background: d.color,
            opacity: 0.35,
            animationDelay: d.delay,
            animationDuration: d.dur,
          }}
        />
      ))}
    </div>
  );
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Número que conta de 0 até o valor quando aparece na tela. */
export function CountUp({ value, duration = 1400, className }: { value: number | undefined; duration?: number; className?: string }) {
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
          setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
          if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, value, duration, reduced]);

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {value === undefined ? '–' : (reduced ? target : shown).toLocaleString()}
    </span>
  );
}

/** Faixa que rola infinitamente. Pausa no hover; o conteúdo é duplicado para o loop. */
export function Marquee({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]', className)}>
      <div className="flex w-max animate-marquee gap-3 group-hover:[animation-play-state:paused]">
        <div className="flex gap-3">{children}</div>
        <div className="flex gap-3" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Ícone em quadrado com gradiente. */
export function IconTile({
  icon: Icon,
  tone = 'blue',
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'green' | 'blue' | 'yellow' | 'orange';
  className?: string;
}) {
  const tones = {
    green: 'from-emerald-400 to-brand-green-strong',
    blue: 'from-sky-400 to-brand-blue',
    yellow: 'from-yellow-300 to-amber-500',
    orange: 'from-amber-400 to-orange-600',
  };
  return (
    <span className={cn('inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-lg shadow-slate-900/10', tones[tone], className)}>
      <Icon className="size-5" aria-hidden />
    </span>
  );
}
