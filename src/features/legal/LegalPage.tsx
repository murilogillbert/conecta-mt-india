import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Container } from '@/app/layouts';
import { PageHeader, EmptyState } from '@/components/common';
import { buttonVariants } from '@/components/ui/button';

// Minuta. O texto final depende da instituição controladora e do DPO (ver plano de implantação).
export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const { t } = useTranslation();
  const sections = t(`legal.${kind}.sections`, { returnObjects: true }) as { title: string; body: string }[];
  return (
    <Container className="max-w-3xl">
      <PageHeader title={t(`legal.${kind}.title`)} />
      <p className="mb-6 rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-900">{t('legal.draft')}</p>
      <div className="flex flex-col gap-6">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-lg font-semibold">{s.title}</h2>
            <p className="mt-1 whitespace-pre-line text-slate-700">{s.body}</p>
          </section>
        ))}
      </div>
    </Container>
  );
}

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <Container>
      <EmptyState>
        <p className="mb-4 text-lg font-semibold">{t('notFound.title')}</p>
        <Link viewTransition to="/" className={buttonVariants()}>{t('notFound.home')}</Link>
      </EmptyState>
    </Container>
  );
}
