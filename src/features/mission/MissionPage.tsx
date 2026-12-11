import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CalendarDays, ExternalLink } from 'lucide-react';
import { Container } from '@/app/layouts';
import { PageHeader } from '@/components/common';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useSiteText } from '@/lib/queries';
import { env } from '@/lib/env';

export function MissionPage() {
  const { t } = useTranslation();
  const text = useSiteText();
  return (
    <Container className="flex flex-col gap-6">
      <PageHeader title={t('mission.title')} subtitle={text('mission.subtitle')} />
      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          <p className="flex items-center gap-2 font-semibold text-brand-blue">
            <CalendarDays className="size-5" aria-hidden /> {text('mission.dates')}
          </p>
          <p className="whitespace-pre-line text-slate-700">{text('mission.body')}</p>
          <div className="flex flex-wrap gap-3">
            <a href={env.missionFormUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'orange', size: 'lg' })}>
              {t('mission.form')} <ExternalLink aria-hidden />
            </a>
            <Link viewTransition to="/cadastro" className={buttonVariants({ variant: 'outline', size: 'lg' })}>{t('mission.signup')}</Link>
          </div>
          <p className="text-xs text-slate-500">{t('mission.formNote')}</p>
        </CardContent>
      </Card>
    </Container>
  );
}
