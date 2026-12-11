import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ExternalLink, MapPin, Truck } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { IconTile } from '@/components/effects';
import { ZpeBenefits } from './ZpeBenefits';
import { env } from '@/lib/env';

const STEPS = ['1', '2', '3', '4', '5'];

export function ZpePage() {
  const { t } = useTranslation();
  return (
    <>
      <section className="photo-navy grain bg-navy text-ivory">
        <img src="/images/logistica.webp" alt="" className="ken-burns inset-0 h-full w-full object-cover" />
        <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <p className="eyebrow eyebrow-light animate-fade-up">ZPE Cáceres · Mato Grosso</p>
          <h1 className="mt-5 max-w-3xl animate-line-in text-4xl font-light leading-tight sm:text-6xl">{t('zpe.title')}</h1>
          <p className="mt-5 max-w-2xl animate-fade-up text-lg text-ivory/75 [animation-delay:300ms]">{t('zpe.subtitle')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={env.zpeSiteUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'yellow', size: 'lg' })}>
              {t('zpe.site')} <ExternalLink aria-hidden />
            </a>
            <Link viewTransition to="/empresas?zpe=1" className={buttonVariants({ variant: 'light', size: 'lg' })}>{t('zpe.ctaCompanies')}</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-20">
        <section aria-labelledby="zpe-benefits">
          <p className="eyebrow">{t('zpe.benefits')}</p>
          <h2 id="zpe-benefits" className="mt-4 text-3xl font-normal text-navy">{t('home.zpe.title')}</h2>
          <div className="mt-10">
            <ZpeBenefits />
          </div>
          <p className="mt-4 text-xs text-slate-500">{t('zpe.legalNote')}</p>
        </section>

        <div className="mt-20 grid gap-10 md:grid-cols-2">
          {[
            { icon: MapPin, title: t('zpe.locationTitle'), body: t('zpe.location') },
            { icon: Truck, title: t('zpe.logisticsTitle'), body: t('zpe.logistics') },
          ].map((b) => (
            <div key={b.title} className="reveal flex gap-5 border-t border-navy/80 pt-6">
              <IconTile icon={b.icon} />
              <div>
                <h3 className="font-display text-xl text-navy">{b.title}</h3>
                <p className="mt-2 leading-relaxed text-slate-600">{b.body}</p>
              </div>
            </div>
          ))}
        </div>

        <section aria-labelledby="zpe-steps" className="mt-20">
          <p className="eyebrow">{t('home.how.eyebrow')}</p>
          <h2 id="zpe-steps" className="mt-4 text-3xl font-normal text-navy">{t('zpe.stepsTitle')}</h2>
          <ol className="mt-10 divide-y divide-line border-y border-line">
            {STEPS.map((s) => (
              <li key={s} className="reveal grid gap-2 py-6 sm:grid-cols-[90px_1fr]">
                <span className="font-display text-4xl font-light text-gold">0{s}</span>
                <p className="self-center text-lg text-slate-700">{t(`zpe.step${s}`)}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link viewTransition to="/cadastro" className={buttonVariants({ size: 'lg' })}>{t('zpe.ctaSignup')}</Link>
          <Link viewTransition to="/empresas?zpe=1" className={buttonVariants({ variant: 'outline', size: 'lg' })}>{t('zpe.ctaCompanies')}</Link>
        </div>
      </div>
    </>
  );
}
