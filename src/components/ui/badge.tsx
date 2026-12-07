import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold [&_svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-slate-100 text-slate-700',
        green: 'bg-emerald-50 text-brand-green-strong ring-1 ring-emerald-200',
        yellow: 'bg-yellow-50 text-yellow-900 ring-1 ring-yellow-200',
        orange: 'bg-orange-50 text-brand-orange-strong ring-1 ring-orange-200',
        blue: 'bg-blue-50 text-brand-blue ring-1 ring-blue-200',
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
