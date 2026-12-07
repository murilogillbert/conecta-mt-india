import br from '@/assets/flags/br.svg';
import india from '@/assets/flags/in.svg';
import { cn } from '@/lib/utils';
import type { Enums } from '@/lib/database.types';

// Bandeiras em SVG: o Windows não exibe emojis de bandeira.
export function Flag({
  country,
  className,
  label,
}: {
  country: Enums<'country_code'>;
  className?: string;
  /** Texto alternativo. Vazio quando o nome do país já aparece ao lado. */
  label?: string;
}) {
  return (
    <img
      src={country === 'BR' ? br : india}
      alt={label ?? ''}
      width={21}
      height={15}
      className={cn('inline-block h-[15px] w-[21px] rounded-[2px] shadow-sm ring-1 ring-black/10', className)}
    />
  );
}
