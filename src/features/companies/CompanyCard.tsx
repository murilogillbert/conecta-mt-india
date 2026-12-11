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
      className="shrink-0 rounded-md bg-white object-contain ring-1 ring-line"
      style={{ width: size, height: size }}
    />
  ) : (
    // Monograma provisório enquanto a empresa não envia o logo
    <div
      aria-hidden
      title={name}
      className="flex shrink-0 items-center justify-center rounded-md bg-navy font-display text-gold ring-1 ring-gold/30"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials(name) || <Building2 className="size-1/2" strokeWidth={1.5} />}
    </div>
  );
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
      viewTransition
      to={`/empresas/${company.id}`}
      className="reveal card-quiet group relative flex h-full flex-col gap-3 rounded-lg border border-line bg-white p-5"
    >
      {/* Fio fino com a cor do país: dourado para Brasil, açafrão para Índia */}
      <span aria-hidden className={cn('absolute left-5 top-0 h-0.5 w-10', company.country === 'BR' ? 'bg-gold' : 'bg-saffron')} />
      <div className="flex items-start gap-3">
        <CompanyLogo url={company.logo_url} name={company.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg text-navy group-hover:text-gold-ink">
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
