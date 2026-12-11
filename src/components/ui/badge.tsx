import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider [&_svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-ivory-2 text-slate-700',
        green: 'bg-emerald-50 text-brand-green-strong ring-1 ring-emerald-200',
        yellow: 'bg-[#faf3dc] text-gold-ink ring-1 ring-gold/30',
        orange: 'bg-[#fbeee2] text-saffron-ink ring-1 ring-saffron/30',
        blue: 'bg-navy/5 text-navy-2 ring-1 ring-navy/15',
        red: 'bg-red-50 text-red-800 ring-1 ring-red-200',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
