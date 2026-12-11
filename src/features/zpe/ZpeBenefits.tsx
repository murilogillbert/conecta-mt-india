import { useTranslation } from 'react-i18next';
import { Briefcase, Factory, MapPin, Package, Sparkles, Stamp, type LucideIcon } from 'lucide-react';
import { Spinner } from '@/components/common';
import { IconTile } from '@/components/effects';
import { useZpeBenefits } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { pick, type Lang } from '@/i18n';

const ICONS: Record<string, LucideIcon> = {
  factory: Factory,
  package: Package,
  stamp: Stamp,
  briefcase: Briefcase,
  'map-pin': MapPin,
};

/** Benefícios da ZPE em grade com divisórias finas. `dark` para fundos marinho. */
export function ZpeBenefits({ dark = false }: { dark?: boolean }) {
  const { i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const { data, isPending } = useZpeBenefits();
  if (isPending) return <Spinner />;
  return (
    <ul className={cn('grid gap-px sm:grid-cols-2 lg:grid-cols-3', dark ? 'bg-white/10' : 'bg-line')}>
      {data?.map((b) => {
        const Icon = (b.icon && ICONS[b.icon]) || Sparkles;
        return (
          <li key={b.id} className={cn('reveal p-7', dark ? 'bg-navy/90' : 'bg-white')}>
            <IconTile icon={Icon} dark={dark} />
            <h3 className={cn('mt-5 font-display text-xl', dark ? 'text-ivory' : 'text-navy')}>{pick(b, 'title', lang)}</h3>
            <p className={cn('mt-2 text-sm leading-relaxed', dark ? 'text-ivory/70' : 'text-slate-600')}>{pick(b, 'body', lang)}</p>
          </li>
        );
      })}
    </ul>
  );
}
