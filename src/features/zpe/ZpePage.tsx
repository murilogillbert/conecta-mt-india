import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ExternalLink, MapPin, Truck } from 'lucide-react';
import { Container } from '@/app/layouts';
import { PageHeader } from '@/components/common';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ZpeBenefits } from './ZpeBenefits';
import { env } from '@/lib/env';

const STEPS = ['1', '2', '3', '4', '5'];

export function ZpePage() {
  const { t } = useTranslation();
  return (
    <Container className="flex flex-col gap-8">
      <PageHeader
        title={t('zpe.title')}
        subtitle={t('zpe.subtitle')}
        actions={
          <a href={env.zpeSiteUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'orange' })}>
            {t('zpe.site')} <ExternalLink aria-hidden />
          </a>
        }
      />
      <section aria-labelledby="zpe-benefits">
        <h2 id="zpe-benefits" className="mb-4 text-xl font-bold">{t('zpe.benefits')}</h2>
        <ZpeBenefits />
        <p className="mt-3 text-xs text-slate-500">{t('zpe.legalNote')}</p>
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><MapPin className="size-5 text-brand-blue" aria-hidden /> {t('zpe.locationTitle')}</CardTitle></CardHeader>
          <CardContent><p className="text-slate-700">{t('zpe.location')}</p></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Truck className="size-5 text-brand-blue" aria-hidden /> {t('zpe.logisticsTitle')}</CardTitle></CardHeader>
          <CardContent><p className="text-slate-700">{t('zpe.logistics')}</p></CardContent>
        </Card>
      </div>
      <section aria-labelledby="zpe-steps">
        <h2 id="zpe-steps" className="mb-4 text-xl font-bold">{t('zpe.stepsTitle')}</h2>
        <ol className="grid gap-3">
          {STEPS.map((s) => (
            <li key={s} className="reveal card-lift flex gap-4 rounded-2xl border border-slate-200/80 bg-white/90 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-brand-orange to-brand-orange-strong font-bold text-white shadow-md shadow-orange-900/20">{s}</span>
              <p className="pt-1 text-slate-700">{t(`zpe.step${s}`)}</p>
            </li>
          ))}
        </ol>
      </section>
      <div className="flex flex-wrap gap-3">
        <Link to="/cadastro" className={buttonVariants({ size: 'lg' })}>{t('zpe.ctaSignup')}</Link>
        <Link to="/empresas?zpe=1" className={buttonVariants({ variant: 'outline', size: 'lg' })}>{t('zpe.ctaCompanies')}</Link>
      </div>
    </Container>
  );
}
