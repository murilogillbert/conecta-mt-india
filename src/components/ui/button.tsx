import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold tracking-wide transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:transition-transform hover:[&_svg:last-child]:translate-x-0.5',
  {
    variants: {
      variant: {
        // Ação principal: marinho sobre fundo claro
        default: 'bg-navy text-ivory hover:bg-navy-3',
        blue: 'bg-navy text-ivory hover:bg-navy-3',
        // Ação de destaque: dourado (usar com moderação)
        yellow: 'bg-gold text-navy hover:bg-[#d8b33c]',
        orange: 'bg-gold text-navy hover:bg-[#d8b33c]',
        outline: 'border border-navy/25 bg-transparent text-navy hover:border-navy hover:bg-navy/5',
        // Contorno claro para fundos escuros
        light: 'border border-ivory/40 bg-transparent text-ivory hover:border-ivory hover:bg-ivory/10',
        ghost: 'text-ink hover:bg-navy/5',
        destructive: 'bg-red-700 text-white hover:bg-red-800',
        link: 'text-navy-2 underline-offset-4 hover:underline px-0',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-12 px-6 text-[0.95rem]',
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
