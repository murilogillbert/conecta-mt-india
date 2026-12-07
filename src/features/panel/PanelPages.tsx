import * as React from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowRight, Check, Inbox, Send, X } from 'lucide-react';
import { EmptyState, ErrorState, PageHeader, Spinner } from '@/components/common';
import { StatusBadge } from '@/components/StatusBadge';
import { Flag } from '@/components/Flag';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CompanyCard } from '@/features/companies/CompanyCard';
import { CompanyForm, LogoUploader } from '@/features/companies/CompanyForm';
import { ContactsManager, InterestsManager, ProductsManager } from '@/features/companies/managers';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { callApi } from '@/lib/api';
import { useSectorName } from '@/lib/queries';
import { errorKey, formatDate } from '@/lib/utils';
import type { Tables } from '@/lib/database.types';

function NeedsCompany() {
  const { t } = useTranslation();
  return (
    <EmptyState>
      <p className="mb-4">{t('panel.needsCompany')}</p>
      <Link to="/painel/perfil" className={buttonVariants()}>{t('panel.createProfile')}</Link>
    </EmptyState>
  );
}

/** Renderiza a página só quando a empresa do usuário já existe. */
function WithCompany({ children }: { children: (company: Tables<'companies'>) => React.ReactNode }) {
  const { company, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!company) return <NeedsCompany />;
  return <>{children(company)}</>;
}

function useCompleteness(company: Tables<'companies'> | null) {
  return useQuery({
    queryKey: ['me', 'completeness', company?.id],
    enabled: !!company,
    queryFn: async () => {
      const id = company!.id;
      const count = async (table: 'products' | 'interests' | 'contacts') => {
        const { count, error } = await supabase.from(table).select('id', { count: 'exact', head: true }).eq('company_id', id);
        if (error) throw error;
        return count ?? 0;
      };
      const [products, interests, contacts] = await Promise.all([count('products'), count('interests'), count('contacts')]);
      const checks = {
        description: !!company!.description,
        description_en: !!company!.description_en,
        logo: !!company!.logo_url,
        website: !!company!.website,
        products: products > 0,
        interests: interests > 0,
        contacts: contacts > 0,
      };
      const done = Object.values(checks).filter(Boolean).length;
      return { checks, percent: Math.round((done / Object.keys(checks).length) * 100) };
    },
  });
}

export function useSuggestions(companyId: string | undefined, localOnly = false) {
  return useQuery({
    queryKey: ['suggestions', companyId, localOnly],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('suggest_partners', { p_company_id: companyId!, p_local_only: localOnly });
      if (error) throw error;
      return data;
    },
  });
}

type ConnectionRow = Tables<'connection_requests'> & {
  from: Pick<Tables<'companies'>, 'id' | 'name' | 'trade_name' | 'country'> | null;
  to: Pick<Tables<'companies'>, 'id' | 'name' | 'trade_name' | 'country'> | null;
};

export const CONNECTION_SELECT =
  '*, from:companies!connection_requests_from_company_fkey(id, name, trade_name, country), to:companies!connection_requests_to_company_fkey(id, name, trade_name, country)';

function useMyConnections(companyId: string | undefined) {
  return useQuery({
    queryKey: ['connections', companyId],
    enabled: !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('connection_requests')
        .select(CONNECTION_SELECT)
        .or(`from_company.eq.${companyId},to_company.eq.${companyId}`)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as ConnectionRow[];
    },
  });
}

export function DashboardPage() {
  const { t } = useTranslation();
  const { company, profile } = useAuth();
  const completeness = useCompleteness(company);
  const connections = useMyConnections(company?.id);
  const suggestions = useSuggestions(company?.status === 'verificada' ? company.id : undefined);
  const pendingReceived = connections.data?.filter((c) => c.to_company === company?.id && c.status === 'enviado').length ?? 0;

  return (
    <>
      <PageHeader title={t('panel.dashboard.title', { name: profile?.full_name ?? '' })} />
      <WithCompany>
        {(c) => (
          <div className="flex flex-col gap-6">
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
                <div>
                  <p className="text-sm text-slate-600">{t('panel.dashboard.status')}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-semibold">{c.trade_name || c.name}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-2 max-w-xl text-sm text-slate-600">{t(`panel.dashboard.statusHelp.${c.status}`)}</p>
                  {c.status === 'rejeitada' && c.rejection_reason && (
                    <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">{t('panel.dashboard.reason')}: {c.rejection_reason}</p>
                  )}
                </div>
                <Link to="/painel/perfil" className={buttonVariants({ variant: 'outline' })}>{t('panel.dashboard.editProfile')}</Link>
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader><CardTitle>{t('panel.dashboard.completeness')}</CardTitle></CardHeader>
                <CardContent>
                  {completeness.data ? (
                    <>
                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={completeness.data.percent} aria-valuemin={0} aria-valuemax={100} aria-label={t('panel.dashboard.completeness')}>
                        <div
                          className="h-full rounded-full bg-linear-to-r from-brand-green via-brand-yellow to-brand-orange transition-[width] duration-1000 ease-out"
                          style={{ width: `${completeness.data.percent}%` }}
                        />
                      </div>
                      <p className="mt-2 text-sm font-semibold">{completeness.data.percent}%</p>
                      <ul className="mt-3 grid gap-1 text-sm">
                        {Object.entries(completeness.data.checks).map(([k, ok]) => (
                          <li key={k} className="flex items-center gap-2">
                            {ok ? <Check className="size-4 text-brand-green-strong" aria-hidden /> : <X className="size-4 text-slate-400" aria-hidden />}
                            <span className={ok ? '' : 'text-slate-600'}>{t(`panel.dashboard.checks.${k}`)}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : <Spinner />}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>{t('panel.dashboard.connections')}</CardTitle></CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <p className="text-3xl font-bold text-brand-blue">{pendingReceived}</p>
                  <p className="text-sm text-slate-600">{t('panel.dashboard.pendingReceived')}</p>
                  <Link to="/painel/conexoes" className={buttonVariants({ variant: 'outline', size: 'sm' })}>{t('panel.dashboard.seeConnections')} <ArrowRight aria-hidden /></Link>
                </CardContent>
              </Card>
            </div>

            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold">{t('panel.dashboard.suggestions')}</h2>
                <Link to="/painel/oportunidades" className={buttonVariants({ variant: 'link' })}>{t('common.seeAll')}</Link>
              </div>
              {c.status !== 'verificada' ? (
                <EmptyState>{t('panel.dashboard.suggestionsAfterVerify')}</EmptyState>
              ) : suggestions.isPending ? <Spinner /> : suggestions.data?.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {suggestions.data.slice(0, 3).map((s) => <CompanyCard key={s.company_id} company={{ ...s, id: s.company_id }} />)}
                </div>
              ) : (
                <EmptyState>{t('panel.opportunities.noSuggestions')}</EmptyState>
              )}
            </section>
          </div>
        )}
      </WithCompany>
    </>
  );
}

function DeleteAccount() {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = React.useState(false);

  async function run() {
    if (window.prompt(t('panel.profile.deleteConfirm')) !== t('panel.profile.deleteWord')) return;
    setBusy(true);
    try {
      await callApi('account/delete', { body: { confirm: true } });
      await signOut();
      toast.success(t('panel.profile.deleted'));
      navigate('/');
    } catch (e) {
      toast.error(t(errorKey(e)));
      setBusy(false);
    }
  }

  return (
    <Card className="border-red-200">
      <CardHeader><CardTitle className="text-red-800">{t('panel.profile.dangerTitle')}</CardTitle></CardHeader>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-sm text-slate-700">{t('panel.profile.dangerText')}</p>
        <Button variant="destructive" disabled={busy} onClick={() => void run()}>{t('panel.profile.delete')}</Button>
      </CardContent>
    </Card>
  );
}

export function ProfilePage() {
  const { t } = useTranslation();
  const { company, loading, refresh } = useAuth();
  if (loading) return <Spinner />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('panel.profile.title')} subtitle={company ? undefined : t('panel.profile.createSubtitle')} />
      {company && (
        <Card>
          <CardHeader><CardTitle>{t('company.logo')}</CardTitle></CardHeader>
          <CardContent><LogoUploader company={company} onChange={() => void refresh()} /></CardContent>
        </Card>
      )}
      <Card>
        <CardContent className="pt-5">
          <CompanyForm company={company} mode="owner" />
        </CardContent>
      </Card>
      <DeleteAccount />
    </div>
  );
}

export function PanelProductsPage() {
  return <WithCompany>{(c) => <ProductsManager companyId={c.id} defaultSector={c.sector_id} />}</WithCompany>;
}
export function PanelInterestsPage() {
  return <WithCompany>{(c) => <InterestsManager companyId={c.id} />}</WithCompany>;
}
export function PanelContactsPage() {
  return <WithCompany>{(c) => <ContactsManager companyId={c.id} />}</WithCompany>;
}

function SuggestionGrid({ companyId, localOnly }: { companyId: string; localOnly?: boolean }) {
  const { t } = useTranslation();
  const q = useSuggestions(companyId, localOnly);
  if (q.isPending) return <Spinner />;
  if (q.error) return <ErrorState error={q.error} />;
  if (!q.data.length) return <EmptyState>{t(localOnly ? 'panel.opportunities.noSuppliers' : 'panel.opportunities.noSuggestions')}</EmptyState>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {q.data.map((s) => (
        <CompanyCard
          key={s.company_id}
          company={{ ...s, id: s.company_id }}
          extra={s.matched_products.length > 0 && <Badge variant="blue">{s.matched_products.slice(0, 2).join(', ')}</Badge>}
        />
      ))}
    </div>
  );
}

export function OpportunitiesList() {
  const { t, i18n } = useTranslation();
  const sectorName = useSectorName();
  const { data, isPending, error } = useQuery({
    queryKey: ['opportunities', 'published'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*, institution:institutions(acronym, name)')
        .eq('is_published', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  if (isPending) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  if (!data.length) return <EmptyState>{t('panel.opportunities.none')}</EmptyState>;
  return (
    <ul className="grid gap-3">
      {data.map((o) => (
        <li key={o.id} className="rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{o.title}</span>
            {o.kind && <Badge variant="blue">{t(`interest.${o.kind}`)}</Badge>}
            {o.sector_id && <Badge>{sectorName(o.sector_id)}</Badge>}
            {o.target_country && <Flag country={o.target_country} label={t(`country.${o.target_country}`)} />}
          </div>
          {o.description && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{o.description}</p>}
          <p className="mt-2 text-xs text-slate-500">
            {o.institution?.acronym}
            {o.expires_at && ` · ${t('panel.opportunities.until', { date: formatDate(o.expires_at, i18n.language) })}`}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function PanelOpportunitiesPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t('panel.opportunities.title')} />
      <WithCompany>
        {(c) => (
          <div className="flex flex-col gap-8">
            <section>
              <h2 className="mb-3 text-lg font-semibold">{t('panel.opportunities.published')}</h2>
              <OpportunitiesList />
            </section>
            <section>
              <h2 className="mb-1 text-lg font-semibold">{t('panel.opportunities.partners')}</h2>
              <p className="mb-3 text-sm text-slate-600">{t('panel.opportunities.partnersHelp')}</p>
              {c.status === 'verificada' ? <SuggestionGrid companyId={c.id} /> : <EmptyState>{t('panel.dashboard.suggestionsAfterVerify')}</EmptyState>}
            </section>
            {c.country === 'IN' && c.status === 'verificada' && (
              <section>
                <h2 className="mb-1 text-lg font-semibold">{t('panel.opportunities.suppliers')}</h2>
                <p className="mb-3 text-sm text-slate-600">{t('panel.opportunities.suppliersHelp')}</p>
                <SuggestionGrid companyId={c.id} localOnly />
              </section>
            )}
          </div>
        )}
      </WithCompany>
    </>
  );
}

export function PanelConnectionsPage() {
  const { t, i18n } = useTranslation();
  const { company } = useAuth();
  const queryClient = useQueryClient();
  const q = useMyConnections(company?.id);

  const answer = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'aceito' | 'recusado' }) => {
      const { error } = await supabase.from('connection_requests').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t('common.saved'));
      await queryClient.invalidateQueries({ queryKey: ['connections'] });
      await queryClient.invalidateQueries({ queryKey: ['contacts'] });
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('connection_requests').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['connections'] }),
    onError: (e) => toast.error(t(errorKey(e))),
  });

  const render = (rows: ConnectionRow[], direction: 'received' | 'sent') =>
    rows.length === 0 ? (
      <EmptyState>{t('panel.connections.none')}</EmptyState>
    ) : (
      <ul className="flex flex-col gap-2">
        {rows.map((r) => {
          const other = direction === 'received' ? r.from : r.to;
          return (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-4 transition-shadow hover:shadow-md">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-medium">
                  {other ? (
                    <Link to={`/empresas/${other.id}`} className="flex items-center gap-2 text-brand-blue hover:underline">
                      <Flag country={other.country} /> {other.trade_name || other.name}
                    </Link>
                  ) : t('panel.connections.unavailable')}
                  <Badge variant={r.status === 'aceito' ? 'green' : r.status === 'recusado' ? 'red' : 'default'}>{t(`connection.${r.status}`)}</Badge>
                </p>
                {r.message && <p className="mt-1 whitespace-pre-line text-sm text-slate-700">“{r.message}”</p>}
                <p className="mt-1 text-xs text-slate-500">{formatDate(r.created_at, i18n.language)}</p>
                {r.status === 'aceito' && other && (
                  <Link to={`/empresas/${other.id}`} className="mt-1 inline-block text-sm font-semibold text-brand-green-strong hover:underline">{t('panel.connections.seeContacts')}</Link>
                )}
              </div>
              <div className="flex gap-2">
                {direction === 'received' && r.status === 'enviado' && (
                  <>
                    <Button size="sm" onClick={() => answer.mutate({ id: r.id, status: 'aceito' })}><Check aria-hidden /> {t('panel.connections.accept')}</Button>
                    <Button size="sm" variant="outline" onClick={() => answer.mutate({ id: r.id, status: 'recusado' })}>{t('panel.connections.refuse')}</Button>
                  </>
                )}
                {direction === 'sent' && r.status === 'enviado' && (
                  <Button size="sm" variant="ghost" onClick={() => cancel.mutate(r.id)}>{t('panel.connections.cancel')}</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    );

  return (
    <>
      <PageHeader title={t('panel.connections.title')} subtitle={t('panel.connections.subtitle')} />
      <WithCompany>
        {(c) =>
          q.isPending ? <Spinner /> : q.error ? <ErrorState error={q.error} /> : (
            <div className="flex flex-col gap-8">
              <section>
                <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Inbox className="size-5" aria-hidden /> {t('panel.connections.received')}</h2>
                {render(q.data.filter((r) => r.to_company === c.id), 'received')}
              </section>
              <section>
                <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Send className="size-5" aria-hidden /> {t('panel.connections.sent')}</h2>
                {render(q.data.filter((r) => r.from_company === c.id), 'sent')}
              </section>
            </div>
          )
        }
      </WithCompany>
    </>
  );
}
