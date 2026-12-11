import * as React from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Flag } from '@/components/Flag';
import { Spinner } from '@/components/common';
import { CountUp } from '@/components/effects';
import { CompanyCard } from '@/features/companies/CompanyCard';
import { ZpeBenefits } from '@/features/zpe/ZpeBenefits';
import { ProductRow, type ProductWithCompany } from '@/features/products/ProductRow';
import { supabase } from '@/lib/supabase';
import { useInstitutions, usePublicStats, useSiteText } from '@/lib/queries';
import { env } from '@/lib/env';
import { cn } from '@/lib/utils';
import { EXPORTACOES_MT_INDIA, FONTES, NUMEROS, PAUTA_MT_INDIA } from '@/content/dados';
import type { Enums } from '@/lib/database.types';

// O globo (WebGL) carrega depois do texto, para não atrasar a primeira pintura.
const Globe = React.lazy(() => import('./Globe'));

function useNumberFormat() {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-US' : 'pt-BR';
  return (n: number, digits = 0) => n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function Source({ fonte, dark = false }: { fonte: { nome: string; url: string }; dark?: boolean }) {
  const { t } = useTranslation();
  return (
    <p className={cn('text-xs', dark ? 'text-ivory/50' : 'text-slate-500')}>
      {t('home.source')}:{' '}
      <a href={fonte.url} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-gold">
        {fonte.nome}
      </a>
    </p>
  );
}

function SectionTitle({ eyebrow, title, subtitle, dark = false, className }: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('reveal max-w-2xl', className)}>
      <p className={cn('eyebrow', dark && 'eyebrow-light')}>{eyebrow}</p>
      <h2 className={cn('mt-4 text-3xl font-normal leading-tight sm:text-[2.6rem]', dark ? 'text-ivory' : 'text-navy')}>{title}</h2>
      {subtitle && <p className={cn('mt-4 text-[1.05rem] leading-relaxed', dark ? 'text-ivory/70' : 'text-slate-600')}>{subtitle}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ hero

function Hero() {
  const { t } = useTranslation();
  const text = useSiteText();
  const fmt = useNumberFormat();
  const lines = text('home.hero.title').split('\n');

  return (
    <section className="photo-navy grain bg-navy text-ivory">
      <img src="/images/hero-industria.webp" alt="" fetchPriority="high" className="ken-burns inset-0 h-full w-full object-cover" />
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-16 pt-16 sm:pt-24 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="eyebrow eyebrow-light animate-fade-up">{t('home.hero.badge')}</p>
          <h1 className="mt-6 text-[2.4rem] font-light leading-[1.06] sm:text-[3.4rem] xl:text-[3.75rem]">
            {lines.map((l, i) => (
              <span key={i} className="block animate-line-in sm:whitespace-nowrap" style={{ animationDelay: `${150 + i * 140}ms` }}>
                {i === lines.length - 1 ? <em className="font-normal not-italic text-gold">{l}</em> : l}
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-xl animate-fade-up text-lg leading-relaxed text-ivory/75 [animation-delay:500ms]">{text('home.hero.subtitle')}</p>
          <div className="mt-9 flex animate-fade-up flex-wrap gap-3 [animation-delay:650ms]">
            <Link viewTransition to="/cadastro" className={buttonVariants({ variant: 'yellow', size: 'lg' })}>
              {t('home.hero.ctaSignup')} <ArrowRight aria-hidden />
            </Link>
            <a href={env.missionFormUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'light', size: 'lg' })}>
              {t('home.hero.ctaMission')} <ExternalLink aria-hidden />
            </a>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[520px]">
          <React.Suspense fallback={<div className="aspect-square w-full" />}>
            <Globe />
          </React.Suspense>
          {/* Legenda fixa abaixo do globo: como ele gira, rótulos sobre o mapa ficariam fora do lugar */}
          <p className="mt-4 flex items-center justify-center gap-3 text-xs font-medium text-ivory/80">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-gold" aria-hidden />
              <Flag country="BR" /> Cáceres · MT
            </span>
            <span className="h-px w-10 bg-gold/60" aria-hidden />
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-saffron" aria-hidden />
              <Flag country="IN" /> Mumbai
            </span>
          </p>
        </div>
      </div>

      {/* faixa de números do estado e do comércio bilateral */}
      <div className="border-t border-white/10 bg-navy/60">
        <dl className="mx-auto grid max-w-6xl gap-px px-4 sm:grid-cols-3">
          {[
            { v: NUMEROS.exportacoesMt2025, f: (n: number) => `US$ ${fmt(n, 1)} ${t('home.units.bi')}`, l: t('home.hero.statExports') },
            { v: NUMEROS.mtIndia2025, f: (n: number) => `US$ ${fmt(n)} ${t('home.units.mi')}`, l: t('home.hero.statIndia') },
            { v: NUMEROS.crescimentoMtIndia, f: (n: number) => `${fmt(n, 1)}×`, l: t('home.hero.statGrowth') },
          ].map((s) => (
            <div key={s.l} className="py-6 sm:px-6 sm:first:pl-0">
              <dd className="font-display text-3xl text-gold sm:text-4xl">
                <CountUp value={s.v} format={s.f} />
              </dd>
              <dt className="mt-1 text-sm text-ivory/65">{s.l}</dt>
            </div>
          ))}
        </dl>
        <div className="mx-auto max-w-6xl px-4 pb-5">
          <Source fonte={FONTES.observatorio} dark />
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ por que MT

function WhyMt() {
  const { t } = useTranslation();
  const fmt = useNumberFormat();
  const items = [
    { k: t('home.why.item1Title'), v: t('home.why.item1Body'), src: FONTES.mapa },
    { k: `US$ ${fmt(NUMEROS.exportacoesMt2025, 1)} ${t('home.units.bi')}`, v: t('home.why.item2Body'), src: FONTES.sedec },
    { k: String(NUMEROS.paisesCompradores2025), v: t('home.why.item3Body'), src: FONTES.comexPaises },
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 py-24">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div>
          <SectionTitle eyebrow={t('home.why.eyebrow')} title={t('home.why.title')} subtitle={t('home.why.subtitle')} />
          <dl className="mt-10 divide-y divide-line border-y border-line">
            {items.map((i) => (
              <div key={i.k} className="reveal grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-6">
                <dt className="font-display text-2xl text-navy">{i.k}</dt>
                <dd className="text-slate-600">
                  {i.v}
                  <a href={i.src.url} target="_blank" rel="noreferrer" className="ml-1 text-xs text-slate-400 underline decoration-dotted hover:text-gold-ink">
                    {t('home.sourceShort')}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <figure className="reveal relative">
          <img src="/images/fiemt-etanol-graos.webp" alt={t('home.why.photoAlt')} loading="lazy" className="aspect-[4/5] w-full rounded-sm object-cover" />
          <img
            src="/images/algodao.webp"
            alt=""
            loading="lazy"
            className="absolute -bottom-8 -left-8 hidden aspect-square w-44 rounded-sm border-8 border-ivory object-cover shadow-xl sm:block"
          />
          <figcaption className="mt-3 text-right text-xs text-slate-500">{t('home.why.photoCredit')}</figcaption>
        </figure>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ MT → Índia

function IndiaTrade() {
  const { t } = useTranslation();
  const fmt = useNumberFormat();
  const max = Math.max(...EXPORTACOES_MT_INDIA.map((e) => e.valor));
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionTitle eyebrow={t('home.india.eyebrow')} title={t('home.india.title')} subtitle={t('home.india.subtitle')} />
        <div className="mt-14 grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          {/* gráfico de barras em CSS: cresce quando entra na tela */}
          <figure className="reveal">
            <figcaption className="mb-6 text-sm font-medium text-slate-600">{t('home.india.chartTitle')}</figcaption>
            <div className="flex h-64 items-end gap-3 border-b border-line sm:gap-5" role="img" aria-label={t('home.india.chartAria')}>
              {EXPORTACOES_MT_INDIA.map((e) => (
                <div key={e.ano} className="flex h-full flex-1 flex-col justify-end text-center">
                  <span className="mb-2 text-xs font-semibold text-navy tabular-nums">{fmt(e.valor)}</span>
                  <span
                    className={cn('reveal block origin-bottom rounded-t-sm', e.parcial ? 'bg-gold/50' : e.ano === '2025' ? 'bg-gold' : 'bg-navy-2')}
                    style={{ height: `${(e.valor / max) * 100}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-3 sm:gap-5">
              {EXPORTACOES_MT_INDIA.map((e) => (
                <span key={e.ano} className="flex-1 text-center text-xs text-slate-500">{e.ano}</span>
              ))}
            </div>
            <p className="mt-4 text-xs text-slate-500">{t('home.india.chartNote')}</p>
          </figure>

          <div className="reveal">
            <p className="text-sm font-medium text-slate-600">{t('home.india.basketTitle')}</p>
            <ul className="mt-5 space-y-4">
              {PAUTA_MT_INDIA.map((p) => (
                <li key={p.chave}>
                  <div className="flex justify-between text-sm">
                    <span className="text-navy">{t(`home.india.basket.${p.chave}`)}</span>
                    <span className="font-semibold tabular-nums text-navy">{p.pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1 bg-ivory-2">
                    <div className="h-full bg-saffron" style={{ width: `${(p.pct / 35) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-line pt-6">
              <div>
                <p className="font-display text-3xl text-navy">US$ {fmt(NUMEROS.brasilParaIndia2025, 1)} {t('home.units.bi')}</p>
                <p className="mt-1 text-sm text-slate-600">{t('home.india.brToIn')}</p>
              </div>
              <div>
                <p className="font-display text-3xl text-navy">{fmt(NUMEROS.foraDoAcordo, 1)}%</p>
                <p className="mt-1 text-sm text-slate-600">{t('home.india.outsideAgreement')}</p>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-10 space-y-1">
          <Source fonte={FONTES.observatorio} />
          <Source fonte={FONTES.bilateral} />
          <Source fonte={FONTES.cni} />
        </div>

        <figure className="reveal relative mt-16 overflow-hidden rounded-sm">
          <img src="/images/mumbai.webp" alt={t('home.india.photoAlt')} loading="lazy" className="h-72 w-full object-cover sm:h-96" />
          <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-navy/85 to-transparent p-6 pt-20 text-ivory">
            <p className="font-display text-2xl sm:text-3xl">{t('home.india.photoQuote')}</p>
            <p className="mt-1 text-xs text-ivory/60">{t('home.india.photoCredit')}</p>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ ZPE

function ZpeThesis() {
  const { t } = useTranslation();
  return (
    <section className="photo-navy grain bg-navy py-24 text-ivory">
      <img src="/images/logistica.webp" alt="" loading="lazy" className="inset-0 h-full w-full object-cover opacity-60" />
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionTitle dark eyebrow={t('home.zpe.eyebrow')} title={t('home.zpe.title')} subtitle={t('home.zpe.subtitle')} />
          <div className="flex flex-wrap gap-3">
            <Link viewTransition to="/zpe-caceres" className={buttonVariants({ variant: 'yellow' })}>
              {t('home.zpe.more')} <ArrowRight aria-hidden />
            </Link>
            <a href={env.zpeSiteUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'light' })}>
              {t('home.zpe.site')} <ExternalLink aria-hidden />
            </a>
          </div>
        </div>
        <div className="mt-14">
          <ZpeBenefits dark />
        </div>
        <p className="mt-8 text-xs text-ivory/50">{t('zpe.legalNote')}</p>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ como funciona

const STEPS = [1, 2, 3, 4] as const;

/**
 * No desktop, a coluna da esquerda fica fixa e mostra o passo atual;
 * os passos da direita acendem conforme passam pelo meio da tela.
 * No celular (ou sem rolagem fixa), vira uma lista simples, toda visível.
 */
function HowItWorks() {
  const { t } = useTranslation();
  const [active, setActive] = React.useState(1);
  const refs = React.useRef<(HTMLLIElement | null)[]>([]);

  React.useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        }
      },
      // só conta como "atual" o passo que cruza a faixa central da tela
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section className="border-y border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-24 lg:self-start lg:py-10">
          <SectionTitle eyebrow={t('home.how.eyebrow')} title={t('home.how.title')} />
          <div className="mt-12 hidden lg:block" aria-hidden>
            <p className="font-display text-[7rem] font-light leading-none text-gold tabular-nums">
              <span key={active} className="inline-block animate-fade-up">0{active}</span>
              <span className="text-3xl text-slate-300"> / 0{STEPS.length}</span>
            </p>
            <div className="mt-8 grid grid-cols-4 gap-2">
              {STEPS.map((s) => (
                <span key={s} className="h-px bg-line">
                  <span
                    className="block h-full origin-left bg-gold transition-transform duration-500"
                    style={{ transform: `scaleX(${s <= active ? 1 : 0})` }}
                  />
                </span>
              ))}
            </div>
            <p className="mt-4 text-sm text-slate-500">{t(`home.how.step${active}Title`)}</p>
          </div>
        </div>

        <ol>
          {STEPS.map((s) => (
            <li
              key={s}
              ref={(el) => {
                refs.current[s - 1] = el;
              }}
              data-step={s}
              className={cn(
                'border-t border-line py-10 transition-opacity duration-500 first:border-t-0 lg:flex lg:min-h-[62vh] lg:flex-col lg:justify-center lg:border-t-0 lg:py-0',
                s === active ? 'lg:opacity-100' : 'lg:opacity-30',
              )}
            >
              <span className="font-display text-4xl font-light text-gold lg:hidden">0{s}</span>
              <h3 className="mt-3 font-display text-2xl text-navy sm:text-3xl lg:mt-0">{t(`home.how.step${s}Title`)}</h3>
              <p className="mt-4 max-w-md text-[1.05rem] leading-relaxed text-slate-600">{t(`home.how.step${s}Body`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ plataforma

function PlatformNumbers() {
  const { t } = useTranslation();
  const { data } = usePublicStats();
  const items = [
    { label: t('home.numbers.companiesBr'), value: data?.companies_br, flag: 'BR' as const },
    { label: t('home.numbers.companiesIn'), value: data?.companies_in, flag: 'IN' as const },
    { label: t('home.numbers.offers'), value: data?.offers },
    { label: t('home.numbers.demands'), value: data?.demands },
    { label: t('home.numbers.interests'), value: data?.interests },
  ];
  return (
    <section aria-label={t('home.numbers.title')} className="border-y border-line bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="eyebrow">{t('home.numbers.title')}</p>
        <dl className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-5">
          {items.map((i) => (
            <div key={i.label}>
              <dd className="font-display text-4xl text-navy">
                <CountUp value={i.value} />
              </dd>
              <dt className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                {i.flag && <Flag country={i.flag} />} {i.label}
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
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
    <section className="mx-auto max-w-6xl px-4 py-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionTitle eyebrow={t('home.featured.eyebrow')} title={t('home.featured.title')} />
        <Link viewTransition to="/empresas" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          {t('home.featured.all')} <ArrowRight aria-hidden />
        </Link>
      </div>
      <div className="mt-12">
        {isPending ? <Spinner /> : data?.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((c) => <CompanyCard key={c.id} company={c} />)}
          </div>
        ) : (
          <p className="text-slate-600">{t('home.featured.empty')}</p>
        )}
      </div>
    </section>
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

  const column = (title: string, q: typeof offers, accent: string) => (
    <div className="reveal rounded-lg border border-line bg-white p-7">
      <h3 className={cn('border-l-2 pl-3 font-display text-xl text-navy', accent)}>{title}</h3>
      <div className="mt-4">
        {q.isPending ? <Spinner /> : q.data?.length ? (
          <ul className="divide-y divide-line">{q.data.map((p) => <ProductRow key={p.id} product={p} />)}</ul>
        ) : (
          <p className="text-sm text-slate-600">{t('home.market.empty')}</p>
        )}
      </div>
    </div>
  );

  return (
    <section className="bg-ivory-2/60 py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow={t('home.market.eyebrow')} title={t('home.market.title')} />
          <Link viewTransition to="/produtos" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            {t('home.market.all')} <ArrowRight aria-hidden />
          </Link>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {column(t('home.market.offers'), offers, 'border-gold')}
          {column(t('home.market.demands'), demands, 'border-saffron')}
        </div>
      </div>
    </section>
  );
}

function Validators() {
  const { t } = useTranslation();
  const { data } = useInstitutions();
  return (
    <section className="mx-auto max-w-6xl px-4 py-20">
      <div className="text-center">
        <p className="eyebrow justify-center">{t('home.validators.eyebrow')}</p>
        <h2 className="mt-4 text-3xl font-normal text-navy">{t('home.validators.title')}</h2>
        <p className="mx-auto mt-3 max-w-xl text-slate-600">{t('home.validators.subtitle')}</p>
      </div>
      <ul className="mt-12 grid grid-cols-2 border-l border-t border-line sm:grid-cols-4">
        {data?.map((i) => (
          <li key={i.id} className="reveal flex h-32 items-center justify-center border-b border-r border-line p-4 text-center">
            {i.logo_url ? (
              <img src={i.logo_url} alt={i.name} loading="lazy" className="max-h-14 max-w-full object-contain grayscale transition hover:grayscale-0" />
            ) : (
              <span>
                <span className="block font-display text-2xl text-navy">{i.acronym}</span>
                <span className="mt-1 block text-xs text-slate-500">{i.name}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function FinalCta() {
  const { t } = useTranslation();
  return (
    <section className="mx-auto max-w-6xl px-4">
      <div className="photo-navy grain reveal rounded-sm bg-navy px-8 py-16 text-ivory sm:px-14 sm:py-20">
        <img src="/images/textil.webp" alt="" loading="lazy" className="inset-0 h-full w-full object-cover" />
        <p className="eyebrow eyebrow-light">{t('home.final.eyebrow')}</p>
        <h2 className="mt-4 max-w-2xl text-3xl font-normal leading-tight sm:text-5xl">{t('home.final.title')}</h2>
        <p className="mt-4 max-w-xl text-ivory/75">{t('home.final.subtitle')}</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <a href={env.missionFormUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'yellow', size: 'lg' })}>
            {t('home.final.mission')} <ExternalLink aria-hidden />
          </a>
          <Link viewTransition to="/cadastro" className={buttonVariants({ variant: 'light', size: 'lg' })}>
            {t('home.hero.ctaSignup')} <ArrowRight aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  return (
    <>
      <Hero />
      <PlatformNumbers />
      <WhyMt />
      <IndiaTrade />
      <ZpeThesis />
      <HowItWorks />
      <Featured />
      <Market />
      <Validators />
      <FinalCta />
    </>
  );
}
