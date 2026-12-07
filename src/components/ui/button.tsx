import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-transform hover:[&_svg:last-child]:translate-x-0.5',
  {
    variants: {
      variant: {
        default:
          'bg-linear-to-r from-brand-green-strong to-[#066634] text-white shadow-md shadow-emerald-900/25 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-900/30',
        blue: 'bg-linear-to-r from-brand-blue to-[#0a5a7a] text-white shadow-md shadow-blue-900/25 hover:-translate-y-0.5 hover:shadow-lg',
        orange:
          'bg-linear-to-r from-brand-orange to-[#ffa53d] text-ink shadow-md shadow-orange-900/20 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-orange-900/30',
        yellow: 'bg-linear-to-r from-brand-yellow to-[#ffd84d] text-ink shadow-md shadow-yellow-900/20 hover:-translate-y-0.5 hover:shadow-lg',
        outline: 'border border-slate-300 bg-white/90 text-ink hover:-translate-y-0.5 hover:border-brand-blue/40 hover:bg-white hover:shadow-md',
        ghost: 'text-ink hover:bg-slate-100',
        destructive: 'bg-red-700 text-white hover:bg-red-800',
        link: 'text-brand-blue underline-offset-4 hover:underline px-0',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-12 px-6 text-base',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
