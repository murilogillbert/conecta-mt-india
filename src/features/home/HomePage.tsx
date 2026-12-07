import type * as React from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Building2,
  Cpu,
  ExternalLink,
  Factory,
  Handshake,
  PackageOpen,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Flag } from '@/components/Flag';
import { Spinner } from '@/components/common';
import { BubbleBackground, CountUp, FloatingDots, IconTile, Marquee } from '@/components/effects';
import { CompanyCard } from '@/features/companies/CompanyCard';
import { ZpeBenefits } from '@/features/zpe/ZpeBenefits';
import { ProductRow, type ProductWithCompany } from '@/features/products/ProductRow';
import { supabase } from '@/lib/supabase';
import { useInstitutions, usePublicStats, useSectors, useSiteText } from '@/lib/queries';
import { env } from '@/lib/env';
import { cn } from '@/lib/utils';
import { pick, type Lang } from '@/i18n';
import type { Enums } from '@/lib/database.types';

function Section({ title, subtitle, action, children, className, eyebrow }: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  eyebrow?: string;
}) {
  return (
    <section className={cn('mx-auto max-w-6xl px-4 py-14', className)}>
      <div className="reveal mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-orange-strong">{eyebrow}</p>}
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
          {subtitle && <p className="mt-2 max-w-2xl text-slate-600">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

// Arco de rota MT → Índia. O caminho é o mesmo para o traço e para o avião (offset-path).
const ROUTE = 'M40 250 C 160 40, 400 20, 520 170';

function RouteIllustration() {
  return (
    <div className="relative mx-auto aspect-[560/320] w-full max-w-xl">
      <svg viewBox="0 0 560 320" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="route-grad" x1="0" x2="1">
            <stop offset="0" stopColor="#3ddc84" />
            <stop offset=".5" stopColor="#F5C400" />
            <stop offset="1" stopColor="#FF8C1A" />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#fff" stopOpacity=".9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* "globo" com meridianos */}
        <g stroke="#fff" strokeOpacity=".12" fill="none">
          <ellipse cx="280" cy="170" rx="250" ry="140" />
          <ellipse cx="280" cy="170" rx="170" ry="140" />
          <ellipse cx="280" cy="170" rx="80" ry="140" />
          <path d="M30 170h500M60 100h440M60 240h440" />
        </g>
        <path d={ROUTE} fill="none" stroke="#fff" strokeOpacity=".15" strokeWidth="10" strokeLinecap="round" />
        <path
          d={ROUTE}
          className="route-line animate-draw"
          fill="none"
          stroke="url(#route-grad)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="620"
          strokeDashoffset="620"
        />
        <path d={ROUTE} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" strokeDasharray="2 10" />
        {/* avião percorrendo a rota */}
        <g className="animate-fly" style={{ offsetPath: `path('${ROUTE}')`, offsetRotate: 'auto' }}>
          <circle r="16" fill="url(#glow)" />
          <path d="M-9 -5 L10 0 L-9 5 L-5 0 Z" fill="#fff" />
        </g>
        {/* pontos de origem e destino */}
        {[
          { x: 40, y: 250, c: '#3ddc84' },
          { x: 520, y: 170, c: '#FF8C1A' },
        ].map((p) => (
          <g key={p.x}>
            <circle cx={p.x} cy={p.y} r="16" fill={p.c} opacity=".25">
              <animate attributeName="r" values="10;22;10" dur="2.4s" repeatCount="indefinite" />
            </circle>
            <circle cx={p.x} cy={p.y} r="7" fill={p.c} stroke="#fff" strokeWidth="2" />
          </g>
        ))}
      </svg>
      <span className="glass absolute bottom-[4%] left-0 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-ink shadow-lg animate-float">
        <Flag country="BR" /> Cuiabá · MT
      </span>
      <span className="glass absolute right-0 top-[30%] flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-ink shadow-lg animate-float [animation-delay:-3s]">
        <Flag country="IN" /> Mumbai · India
      </span>
    </div>
  );
}

function Hero() {
  const { t } = useTranslation();
  const text = useSiteText();
  return (
    <section className="relative overflow-hidden bg-linear-to-br from-brand-blue-deep via-brand-blue to-[#0b6b5c] bg-[length:200%_200%] text-white animate-gradient">
      <BubbleBackground intense />
      <FloatingDots />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-24 pt-14 sm:pt-20 lg:grid-cols-[1.1fr_1fr]">
        <div className="animate-fade-up">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-yellow-100">
            <Sparkles className="size-3.5 text-brand-yellow" aria-hidden />
            {t('home.hero.badge')}
          </p>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            <span className="text-gradient">{text('home.hero.title')}</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-blue-50/90">{text('home.hero.subtitle')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/cadastro" className={cn(buttonVariants({ variant: 'yellow', size: 'lg' }), 'shimmer')}>
              {t('home.hero.ctaSignup')} <ArrowRight aria-hidden />
            </Link>
            <a href={env.missionFormUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'orange', size: 'lg' })}>
              {t('home.hero.ctaMission')} <ExternalLink aria-hidden />
            </a>
          </div>
          <p className="mt-6 flex items-center gap-2 text-sm text-blue-100/80">
            <Flag country="BR" /> Mato Grosso <ArrowRight className="size-4 text-brand-yellow" aria-hidden /> <Flag country="IN" /> India
          </p>
        </div>
        <div className="animate-fade-up [animation-delay:150ms]">
          <RouteIllustration />
        </div>
      </div>
      {/* onda na base do hero */}
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-12 w-full text-surface-muted" aria-hidden>
        <path d="M0 40 C 360 90, 1080 -10, 1440 40 L1440 80 L0 80 Z" fill="currentColor" />
      </svg>
    </section>
  );
}

function Numbers() {
  const { t } = useTranslation();
  const { data } = usePublicStats();
  const items: { label: string; value?: number; icon: LucideIcon; tone: 'green' | 'blue' | 'yellow' | 'orange'; flag?: 'BR' | 'IN' }[] = [
    { label: t('home.numbers.companiesBr'), value: data?.companies_br, icon: Building2, tone: 'green', flag: 'BR' },
    { label: t('home.numbers.companiesIn'), value: data?.companies_in, icon: Building2, tone: 'orange', flag: 'IN' },
    { label: t('home.numbers.offers'), value: data?.offers, icon: PackageOpen, tone: 'blue' },
    { label: t('home.numbers.demands'), value: data?.demands, icon: ShoppingCart, tone: 'yellow' },
    { label: t('home.numbers.interests'), value: data?.interests, icon: TrendingUp, tone: 'green' },
  ];
  return (
    <section aria-label={t('home.numbers.title')} className="relative mx-auto -mt-14 max-w-6xl px-4">
      <dl className="grid grid-cols-2 gap-2 rounded-3xl border border-white bg-white p-3 shadow-xl shadow-blue-950/10 sm:grid-cols-5">
        {items.map((i, idx) => (
          <div key={i.label} className="card-enter flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-white" style={{ animationDelay: `${idx * 80}ms` }}>
            <IconTile icon={i.icon} tone={i.tone} />
            <div className="min-w-0">
              <dd className="text-2xl font-extrabold text-brand-blue sm:text-3xl">
                <CountUp value={i.value} />
              </dd>
              <dt className="flex items-center gap-1 truncate text-xs font-medium text-slate-600">
                {i.flag && <Flag country={i.flag} />} {i.label}
              </dt>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SectorsMarquee() {
  const { i18n } = useTranslation();
  const { data } = useSectors();
  if (!data?.length) return null;
  const colors = ['bg-emerald-50 text-brand-green-strong ring-emerald-200', 'bg-blue-50 text-brand-blue ring-blue-200', 'bg-yellow-50 text-yellow-900 ring-yellow-200', 'bg-orange-50 text-brand-orange-strong ring-orange-200'];
  return (
    <div className="mx-auto mt-10 max-w-6xl px-4">
      <Marquee>
        {data.map((s, i) => (
          <Link
            key={s.id}
            to={`/empresas?setor=${s.id}`}
            className={cn('whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ring-1 transition-transform hover:scale-105', colors[i % colors.length])}
          >
            {pick(s, 'name', i18n.language as Lang)}
          </Link>
        ))}
      </Marquee>
    </div>
  );
}

function Featured() {
  const { t } = useTranslation();
  const { data, isPending } = useQuery({
    queryKey: ['home', 'featured'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('companies')
        .select('id, name, trade_name, country, state, city, sector_id, logo_url, status, wants_zpe, description, description_en')
        .eq('status', 'verificada')
        .order('verified_at', { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });
  return (
    <Section
      eyebrow={t('home.featured.eyebrow')}
      title={t('home.featured.title')}
      action={<Link to="/empresas" className={buttonVariants({ variant: 'outline', size: 'sm' })}>{t('home.featured.all')} <ArrowRight aria-hidden /></Link>}
    >
      {isPending ? <Spinner /> : data?.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => <CompanyCard key={c.id} company={c} />)}
        </div>
      ) : (
        <p className="text-slate-600">{t('home.featured.empty')}</p>
      )}
    </Section>
  );
}

function Market() {
  const { t } = useTranslation();
  const query = (kind: Enums<'product_kind'>) => ({
    queryKey: ['home', 'products', kind],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*, company:companies!inner(id, name, trade_name, country, status)')
        .eq('kind', kind)
        .eq('company.status', 'verificada')
        .order('created_at', { ascending: false })
        .limit(5);
      if (error) throw error;
      return data as ProductWithCompany[];
    },
  });
  const offers = useQuery(query('oferta'));
  const demands = useQuery(query('demanda'));

  const column = (title: string, q: typeof offers, tone: 'green' | 'orange', icon: LucideIcon) => (
    <div className="reveal card-lift relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm">
      <span aria-hidden className={cn('absolute -right-16 -top-16 size-48 rounded-full', tone === 'green' ? 'bg-emerald-100/70' : 'bg-orange-100/70')} />
      <div className="relative mb-4 flex items-center gap-3">
        <IconTile icon={icon} tone={tone} />
        <h3 className="text-lg font-bold">{title}</h3>
      </div>
      {q.isPending ? <Spinner /> : q.data?.length ? (
        <ul className="relative divide-y divide-slate-100">{q.data.map((p) => <ProductRow key={p.id} product={p} />)}</ul>
      ) : (
        <p className="relative text-sm text-slate-600">{t('home.market.empty')}</p>
      )}
    </div>
  );

  return (
    <Section
      eyebrow={t('home.market.eyebrow')}
      title={t('home.market.title')}
      action={<Link to="/produtos" className={buttonVariants({ variant: 'outline', size: 'sm' })}>{t('home.market.all')} <ArrowRight aria-hidden /></Link>}
    >
      <div className="grid gap-5 md:grid-cols-2">
        {column(t('home.market.offers'), offers, 'green', PackageOpen)}
        {column(t('home.market.demands'), demands, 'orange', ShoppingCart)}
      </div>
    </Section>
  );
}

function Interests() {
  const { t } = useTranslation();
  const { data } = usePublicStats();
  const cards: { kind: Enums<'interest_kind'>; icon: LucideIcon; tone: 'green' | 'blue' | 'yellow' | 'orange' }[] = [
    { kind: 'investimento', icon: TrendingUp, tone: 'green' },
    { kind: 'joint_venture', icon: Handshake, tone: 'blue' },
    { kind: 'instalacao_zpe', icon: Factory, tone: 'orange' },
    { kind: 'tecnologia', icon: Cpu, tone: 'yellow' },
  ];
  return (
    <Section eyebrow={t('home.interests.eyebrow')} title={t('home.interests.title')} subtitle={t('home.interests.subtitle')} className="py-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ kind, icon, tone }) => (
          <Link
            key={kind}
            to={`/empresas?interesse=${kind}`}
            className="reveal card-lift group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm"
          >
            <IconTile icon={icon} tone={tone} className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
            <p className="mt-4 text-lg font-bold">{t(`interest.${kind}`)}</p>
            <p className="mt-1 text-sm text-slate-600">
              <CountUp value={data?.interests_by_kind?.[kind] ?? (data ? 0 : undefined)} className="font-bold text-brand-blue" />{' '}
              {t('home.interests.companies')}
            </p>
            <ArrowRight className="absolute bottom-6 right-6 size-5 text-slate-300 transition-all duration-300 group-hover:translate-x-1 group-hover:text-brand-blue" aria-hidden />
          </Link>
        ))}
      </div>
    </Section>
  );
}

function ZpeBand() {
  const { t } = useTranslation();
  return (
    <section className="relative mt-10 overflow-hidden bg-linear-to-br from-[#2b1600] via-[#7a3a00] to-brand-orange-strong py-4 text-white">
      <BubbleBackground intense className="opacity-70" />
      <div className="relative mx-auto max-w-6xl px-4 py-12">
        <div className="reveal mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-yellow-200">ZPE Cáceres · Mato Grosso</p>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t('home.zpe.title')}</h2>
            <p className="mt-2 max-w-2xl text-orange-50/90">{t('home.zpe.subtitle')}</p>
          </div>
          <a href={env.zpeSiteUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'yellow', size: 'sm' })}>
            {t('home.zpe.site')} <ExternalLink aria-hidden />
          </a>
        </div>
        <ZpeBenefits />
        <Link to="/zpe-caceres" className="mt-6 inline-flex items-center gap-2 font-semibold text-yellow-200 hover:text-white">
          {t('home.zpe.more')} <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

function Validators() {
  const { t } = useTranslation();
  const { data } = useInstitutions();
  return (
    <Section eyebrow={t('home.validators.eyebrow')} title={t('home.validators.title')} subtitle={t('home.validators.subtitle')}>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {data?.map((i, idx) => (
          <li
            key={i.id}
            className="reveal card-lift flex h-28 items-center justify-center rounded-2xl border border-slate-200/80 bg-white/90 p-4"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            {i.logo_url ? (
              <img src={i.logo_url} alt={i.name} loading="lazy" className="max-h-14 max-w-full object-contain" />
            ) : (
              <span className="text-center">
                <span className="text-gradient-dark block text-2xl font-extrabold">{i.acronym}</span>
                <span className="mt-1 block text-xs text-slate-600">{i.name}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}

function FinalCta() {
  const { t } = useTranslation();
  return (
    <section className="mx-auto max-w-6xl px-4">
      <div className="reveal relative overflow-hidden rounded-[2rem] bg-linear-to-r from-brand-blue via-[#0a5a7a] to-brand-green-strong bg-[length:200%_100%] p-8 text-white shadow-2xl shadow-blue-950/20 animate-gradient sm:p-14">
        <BubbleBackground intense />
        <FloatingDots count={10} />
        <div className="relative">
          <h2 className="max-w-2xl text-3xl font-extrabold sm:text-4xl">{t('home.final.title')}</h2>
          <p className="mt-3 max-w-2xl text-blue-50/90">{t('home.final.subtitle')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={env.missionFormUrl} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: 'orange', size: 'lg' }), 'shimmer')}>
              {t('home.final.mission')} <ExternalLink aria-hidden />
            </a>
            <a href={env.zpeSiteUrl} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'border-white/40 bg-white/10 text-white hover:bg-white/20')}>
              {t('home.final.zpe')} <ExternalLink aria-hidden />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <>
      <Hero />
      <Numbers />
      <SectorsMarquee />
      <Featured />
      <Market />
      <Interests />
      <ZpeBand />
      <Validators />
      <FinalCta />
    </>
  );
}
