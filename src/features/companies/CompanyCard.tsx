import type * as React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Building2, MapPin } from 'lucide-react';
import { Flag } from '@/components/Flag';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { useSectorName } from '@/lib/queries';
import { cn } from '@/lib/utils';
import type { Tables } from '@/lib/database.types';

type CardCompany = Pick<
  Tables<'companies'>,
  'id' | 'name' | 'trade_name' | 'country' | 'state' | 'city' | 'sector_id' | 'logo_url'
> &
  Partial<Pick<Tables<'companies'>, 'status' | 'wants_zpe' | 'description' | 'description_en'>>;

/** Descrição no idioma atual, caindo para o outro idioma quando não houver. */
export function companyDescription(
  c: Partial<Pick<Tables<'companies'>, 'description' | 'description_en'>>,
  lang: string,
) {
  return lang === 'en' ? c.description_en || c.description : c.description || c.description_en;
}

export function CompanyLogo({ url, name, size = 48 }: { url: string | null; name: string; size?: number }) {
  return url ? (
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className="shrink-0 rounded-xl bg-white object-contain ring-1 ring-slate-200"
      style={{ width: size, height: size }}
    />
  ) : (
    <div
      aria-hidden
      title={name}
      className={cn('flex shrink-0 items-center justify-center rounded-xl bg-linear-to-br font-bold text-white shadow-md', gradientFor(name))}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(name) || <Building2 className="size-1/2" />}
    </div>
  );
}

const GRADIENTS = [
  'from-emerald-400 to-brand-green-strong',
  'from-sky-400 to-brand-blue',
  'from-amber-300 to-orange-500',
  'from-orange-400 to-rose-500',
  'from-teal-400 to-cyan-700',
  'from-indigo-400 to-brand-blue',
  'from-lime-400 to-emerald-600',
];

/** Cor estável por nome, para o logo provisório. */
function gradientFor(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}

function initials(name: string) {
  return name
    .replace(/\[.*?\]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !/^(ltda|s\.a\.|pvt|ltd|private|limited)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

export function CompanyCard({ company, extra }: { company: CardCompany; extra?: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const sectorName = useSectorName();
  const description = companyDescription(company, i18n.language);
  const place = [company.city, company.state].filter(Boolean).join(' · ');

  return (
    <Link
      to={`/empresas/${company.id}`}
      className="reveal card-lift group relative flex h-full flex-col gap-3 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-4 pt-5 shadow-sm"
    >
      {/* Faixa com as cores do país */}
      <span
        aria-hidden
        className={cn(
          'absolute inset-x-0 top-0 h-1 bg-linear-to-r',
          company.country === 'BR' ? 'from-brand-green via-brand-yellow to-brand-blue' : 'from-brand-orange via-white to-brand-green',
        )}
      />
      {/* Brilho que aparece no hover */}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute -right-10 -top-10 size-32 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100',
          company.country === 'BR' ? 'bg-[radial-gradient(circle,rgb(245_196_0/0.25),transparent_70%)]' : 'bg-[radial-gradient(circle,rgb(255_140_26/0.25),transparent_70%)]',
        )}
      />
      <div className="flex items-start gap-3">
        <CompanyLogo url={company.logo_url} name={company.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink group-hover:text-brand-blue">
            {company.trade_name || company.name}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
            <Flag country={company.country} />
            <span>{t(`country.${company.country}`)}</span>
            {place && (
              <>
                <MapPin className="ml-1 size-3" aria-hidden />
                <span className="truncate">{place}</span>
              </>
            )}
          </p>
        </div>
      </div>
      {description && <p className="line-clamp-2 text-sm text-slate-600">{description}</p>}
      <div className="mt-auto flex flex-wrap gap-1.5">
        {company.status && <StatusBadge status={company.status} />}
        {company.sector_id && <Badge>{sectorName(company.sector_id)}</Badge>}
        {company.wants_zpe && <Badge variant="orange">{t('company.wantsZpeBadge')}</Badge>}
        {extra}
      </div>
    </Link>
  );
}
