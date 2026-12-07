import { useTranslation } from 'react-i18next';
import { Briefcase, Factory, MapPin, Package, Sparkles, Stamp, type LucideIcon } from 'lucide-react';
import { Spinner } from '@/components/common';
import { IconTile } from '@/components/effects';
import { useZpeBenefits } from '@/lib/queries';
import { pick, type Lang } from '@/i18n';

const ICONS: Record<string, LucideIcon> = {
  factory: Factory,
  package: Package,
  stamp: Stamp,
  briefcase: Briefcase,
  'map-pin': MapPin,
};
const TONES = ['orange', 'green', 'blue', 'yellow'] as const;

export function ZpeBenefits() {
  const { i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const { data, isPending } = useZpeBenefits();
  if (isPending) return <Spinner />;
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data?.map((b, i) => {
        const Icon = (b.icon && ICONS[b.icon]) || Sparkles;
        return (
          <li key={b.id} className="reveal card-lift group rounded-2xl border border-slate-200/80 bg-white/95 p-5 text-ink shadow-sm">
            <IconTile icon={Icon} tone={TONES[i % TONES.length]} className="mb-3 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
            <h3 className="font-bold">{pick(b, 'title', lang)}</h3>
            <p className="mt-1 text-sm text-slate-600">{pick(b, 'body', lang)}</p>
          </li>
        );
      })}
    </ul>
  );
}
