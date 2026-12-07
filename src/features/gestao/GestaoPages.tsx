import * as React from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { BadgeCheck, Download, Pencil, Plus, Trash2, XCircle } from 'lucide-react';
import { EmptyState, ErrorState, Field, PageHeader, Spinner } from '@/components/common';
import { StatusBadge } from '@/components/StatusBadge';
import { Flag } from '@/components/Flag';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Checkbox, Input, Label, Select, Textarea } from '@/components/ui/input';
import { CompanyForm, LogoUploader } from '@/features/companies/CompanyForm';
import { ContactsManager, InterestsManager, ProductsManager } from '@/features/companies/managers';
import { sanitizeSearch } from '@/features/companies/CompaniesPage';
import { CONNECTION_SELECT } from '@/features/panel/PanelPages';
import { supabase } from '@/lib/supabase';
import { downloadApi } from '@/lib/api';
import { CountUp } from '@/components/effects';
import { COMPANY_STATUSES, COUNTRIES, INTEREST_KINDS, useInstitutions, useSectorName, useSectors } from '@/lib/queries';
import { cn, emptyToNull, errorKey, formatDate } from '@/lib/utils';
import { pick, type Lang } from '@/i18n';
import type { Enums, Tables, TablesInsert } from '@/lib/database.types';

// ------------------------------------------------------------------ verificação

function useSetStatus() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: Enums<'company_status'>; reason?: string }) => {
      const { error } = await supabase
        .from('companies')
        .update({ status, rejection_reason: status === 'rejeitada' ? reason ?? null : null })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t('common.saved'));
      await queryClient.invalidateQueries({ queryKey: ['gestao'] });
      await queryClient.invalidateQueries({ queryKey: ['company'] });
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });
}

export function VerifyActions({ company }: { company: Pick<Tables<'companies'>, 'id' | 'name' | 'status'> }) {
  const { t } = useTranslation();
  const setStatus = useSetStatus();
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState('');

  return (
    <div className="flex flex-wrap gap-2">
      {company.status !== 'verificada' && (
        <Button size="sm" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: company.id, status: 'verificada' })}>
          <BadgeCheck aria-hidden /> {t('gestao.verify')}
        </Button>
      )}
      {company.status !== 'rejeitada' && (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          <XCircle aria-hidden /> {t('gestao.reject')}
        </Button>
      )}
      {company.status !== 'pendente' && (
        <Button size="sm" variant="ghost" onClick={() => setStatus.mutate({ id: company.id, status: 'pendente' })}>
          {t('gestao.backToPending')}
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={t('gestao.rejectTitle', { name: company.name })}>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!reason.trim()) return toast.error(t('errors.rejection_reason_required'));
              setStatus.mutate({ id: company.id, status: 'rejeitada', reason: reason.trim() }, { onSuccess: () => setOpen(false) });
            }}
          >
            <Label htmlFor="reject-reason">{t('gestao.rejectReason')}</Label>
            <Textarea id="reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button type="submit" variant="destructive">{t('gestao.reject')}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type Stats = { by_status: Record<string, number>; by_country: Record<string, number>; by_source: Record<string, number>; connections: Record<string, number> };

export function GestaoHomePage() {
  const { t, i18n } = useTranslation();
  const sectorName = useSectorName();
  const stats = useQuery({
    queryKey: ['gestao', 'stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('gestao_stats');
      if (error) throw error;
      return data as unknown as Stats;
    },
  });
  const queue = useQuery({
    queryKey: ['gestao', 'queue'],
    queryFn: async () => {
      const { data, error } = await supabase.from('companies').select('*').eq('status', 'pendente').order('created_at');
      if (error) throw error;
      return data;
    },
  });

  async function exportCsv() {
    try {
      await downloadApi('export/companies', `empresas-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) {
      toast.error(t(errorKey(e)));
    }
  }

  const s = stats.data;
  const cards = [
    { label: t('status.pendente'), value: s?.by_status.pendente },
    { label: t('status.verificada'), value: s?.by_status.verificada },
    { label: t('status.rejeitada'), value: s?.by_status.rejeitada },
    { label: t('country.BR'), value: s?.by_country.BR },
    { label: t('country.IN'), value: s?.by_country.IN },
    { label: t('gestao.mapped'), value: s?.by_source.mapeada },
    { label: t('gestao.connectionsAccepted'), value: s?.connections.aceito },
    { label: t('gestao.connectionsPending'), value: s?.connections.enviado },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('gestao.title')}
        actions={<Button variant="outline" onClick={() => void exportCsv()}><Download aria-hidden /> {t('gestao.exportCsv')}</Button>}
      />
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c, i) => (
          <div
            key={c.label}
            className="card-enter card-lift relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <span
              aria-hidden
              className={cn(
                'absolute inset-x-0 top-0 h-1 bg-linear-to-r',
                ['from-yellow-300 to-amber-500', 'from-emerald-400 to-brand-green-strong', 'from-rose-400 to-red-600', 'from-brand-green to-brand-yellow', 'from-brand-orange to-brand-green', 'from-sky-400 to-brand-blue', 'from-emerald-400 to-teal-600', 'from-amber-300 to-orange-500'][i % 8],
              )}
            />
            <dt className="text-xs font-medium text-slate-600">{c.label}</dt>
            <dd className="mt-1 text-3xl font-extrabold text-brand-blue">
              <CountUp value={c.value ?? (s ? 0 : undefined)} />
            </dd>
          </div>
        ))}
      </dl>
      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('gestao.queue')}</h2>
        {queue.isPending ? <Spinner /> : queue.error ? <ErrorState error={queue.error} /> : queue.data.length === 0 ? (
          <EmptyState>{t('gestao.queueEmpty')}</EmptyState>
        ) : (
          <ul className="flex flex-col gap-2">
            {queue.data.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-4 transition-shadow hover:shadow-md">
                <div className="min-w-0 text-sm">
                  <Link to={`/gestao/empresas/${c.id}`} className="flex items-center gap-2 font-semibold text-brand-blue hover:underline">
                    <Flag country={c.country} /> {c.name}
                  </Link>
                  <p className="text-slate-600">
                    {[c.tax_id, sectorName(c.sector_id), [c.city, c.state].filter(Boolean).join('/'), c.website].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-xs text-slate-500">{t('gestao.since', { date: formatDate(c.created_at, i18n.language) })}</p>
                </div>
                <VerifyActions company={c} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ empresas

export function GestaoCompaniesPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const f = { status: params.get('status') ?? '', country: params.get('pais') ?? '', source: params.get('origem') ?? '', q: params.get('q') ?? '' };
  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const list = useQuery({
    queryKey: ['gestao', 'companies', f],
    queryFn: async () => {
      let q = supabase.from('companies').select('*');
      if (f.status) q = q.eq('status', f.status as Enums<'company_status'>);
      if (f.country) q = q.eq('country', f.country as Enums<'country_code'>);
      if (f.source) q = q.eq('source', f.source as Enums<'company_source'>);
      const search = sanitizeSearch(f.q);
      if (search) q = q.or(`name.ilike.*${search}*,trade_name.ilike.*${search}*,tax_id.ilike.*${search}*`);
      const { data, error } = await q.order('name').limit(500);
      if (error) throw error;
      return data;
    },
  });

  return (
    <div>
      <PageHeader
        title={t('gestao.companies')}
        actions={<Link to="/gestao/empresas/nova" className={buttonVariants()}><Plus aria-hidden /> {t('gestao.newMapped')}</Link>}
      />
      <div className="mb-4 grid gap-3 rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm p-4 sm:grid-cols-4">
        <Input type="search" aria-label={t('directory.search')} placeholder={t('gestao.searchPlaceholder')} defaultValue={f.q} onChange={(e) => setFilter('q', e.target.value)} />
        <Select aria-label={t('fields.status')} value={f.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">{t('fields.status')}: {t('common.all')}</option>
          {COMPANY_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
        </Select>
        <Select aria-label={t('fields.country')} value={f.country} onChange={(e) => setFilter('pais', e.target.value)}>
          <option value="">{t('fields.country')}: {t('common.all')}</option>
          {COUNTRIES.map((c) => <option key={c} value={c}>{t(`country.${c}`)}</option>)}
        </Select>
        <Select aria-label={t('fields.source')} value={f.source} onChange={(e) => setFilter('origem', e.target.value)}>
          <option value="">{t('fields.source')}: {t('common.all')}</option>
          <option value="cadastro">{t('source.cadastro')}</option>
          <option value="mapeada">{t('source.mapeada')}</option>
        </Select>
      </div>
      {list.isPending ? <Spinner /> : list.error ? <ErrorState error={list.error} /> : list.data.length === 0 ? (
        <EmptyState>{t('directory.empty')}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">{t('fields.name')}</th>
                <th className="p-3">{t('fields.taxId')}</th>
                <th className="p-3">{t('fields.status')}</th>
                <th className="p-3">{t('fields.source')}</th>
                <th className="p-3"><span className="sr-only">{t('common.actions')}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.data.map((c) => (
                <tr key={c.id}>
                  <td className="p-3">
                    <span className="flex items-center gap-2 font-medium"><Flag country={c.country} /> {c.trade_name || c.name}</span>
                  </td>
                  <td className="p-3 text-slate-600">{c.tax_id}</td>
                  <td className="p-3"><StatusBadge status={c.status} /></td>
                  <td className="p-3">
                    <Badge>{t(`source.${c.source}`)}</Badge>
                    {!c.owner_id && <Badge variant="yellow" className="ml-1">{t('gestao.noOwner')}</Badge>}
                  </td>
                  <td className="p-3 text-right">
                    <Link to={`/gestao/empresas/${c.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                      <Pencil aria-hidden /> {t('common.edit')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function TransferOwner({ companyId }: { companyId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [email, setEmail] = React.useState('');
  const transfer = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('transfer_company', { p_company_id: companyId, p_email: email });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t('gestao.transferred'));
      setEmail('');
      await queryClient.invalidateQueries({ queryKey: ['gestao'] });
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('gestao.transferTitle')}</CardTitle>
        <p className="text-sm text-slate-600">{t('gestao.transferHelp')}</p>
      </CardHeader>
      <CardContent>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); transfer.mutate(); }}>
          <Input type="email" required aria-label={t('fields.email')} placeholder={t('fields.email')} value={email} onChange={(e) => setEmail(e.target.value)} className="max-w-sm" />
          <Button type="submit" disabled={transfer.isPending}>{t('gestao.transfer')}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function GestaoCompanyEditPage() {
  const { id } = useParams();
  const isNew = id === 'nova';
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { data: institutions } = useInstitutions();
  const [tab, setTab] = React.useState<'products' | 'interests' | 'contacts'>('products');

  const q = useQuery({
    queryKey: ['gestao', 'company', id],
    enabled: !isNew && !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('companies').select('*').eq('id', id!).single();
      if (error) throw error;
      return data;
    },
  });

  if (isNew) {
    return (
      <div>
        <PageHeader title={t('gestao.newMapped')} subtitle={t('gestao.newMappedHelp')} />
        <Card><CardContent className="pt-5">
          <CompanyForm mode="staff" onSaved={(c) => navigate(`/gestao/empresas/${c.id}`, { replace: true })} />
        </CardContent></Card>
      </div>
    );
  }
  if (q.isPending) return <Spinner />;
  if (q.error) return <ErrorState error={q.error} />;
  const c = q.data;
  const verifier = institutions?.find((i) => i.id === c.verified_institution_id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={c.trade_name || c.name}
        actions={<Link to={`/empresas/${c.id}`} className={buttonVariants({ variant: 'outline' })}>{t('gestao.publicPage')}</Link>}
      />
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
          <div className="text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={c.status} />
              <Badge>{t(`source.${c.source}`)}</Badge>
              {!c.owner_id && <Badge variant="yellow">{t('gestao.noOwner')}</Badge>}
            </div>
            {c.verified_at && (
              <p className="mt-2 text-slate-600">
                {t('gestao.verifiedInfo', { institution: verifier?.acronym ?? '—', date: formatDate(c.verified_at, i18n.language) })}
              </p>
            )}
            {c.rejection_reason && <p className="mt-1 text-red-800">{t('panel.dashboard.reason')}: {c.rejection_reason}</p>}
          </div>
          <VerifyActions company={c} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t('company.logo')}</CardTitle></CardHeader>
        <CardContent><LogoUploader company={c} onChange={() => void q.refetch()} /></CardContent>
      </Card>
      <Card><CardContent className="pt-5"><CompanyForm company={c} mode="staff" onSaved={() => void q.refetch()} /></CardContent></Card>
      {!c.owner_id && <TransferOwner companyId={c.id} />}
      <div>
        <div role="tablist" className="mb-4 flex gap-1 border-b border-slate-200">
          {(['products', 'interests', 'contacts'] as const).map((k) => (
            <button
              key={k}
              role="tab"
              type="button"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn('-mb-px border-b-2 px-4 py-2 text-sm font-medium', tab === k ? 'border-brand-blue text-brand-blue' : 'border-transparent text-slate-600 hover:text-ink')}
            >
              {t(`panel.nav.${k}`)}
            </button>
          ))}
        </div>
        <div role="tabpanel">
          {tab === 'products' && <ProductsManager companyId={c.id} defaultSector={c.sector_id} />}
          {tab === 'interests' && <InterestsManager companyId={c.id} />}
          {tab === 'contacts' && <ContactsManager companyId={c.id} />}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ oportunidades

const opportunitySchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().max(4000),
  kind: z.string(),
  sector_id: z.string(),
  target_country: z.string(),
  institution_id: z.string(),
  expires_at: z.string(),
  is_published: z.boolean(),
});
type OpportunityForm = z.infer<typeof opportunitySchema>;

function OpportunityEditor({ row, onDone }: { row: Tables<'opportunities'> | null; onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { data: sectors } = useSectors();
  const { data: institutions } = useInstitutions();
  const form = useForm<OpportunityForm>({
    resolver: zodResolver(opportunitySchema),
    defaultValues: {
      title: row?.title ?? '',
      description: row?.description ?? '',
      kind: row?.kind ?? '',
      sector_id: row?.sector_id ?? '',
      target_country: row?.target_country ?? '',
      institution_id: row?.institution_id ?? '',
      expires_at: row?.expires_at ?? '',
      is_published: row?.is_published ?? false,
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = emptyToNull(values) as unknown as TablesInsert<'opportunities'>;
    const { error } = row
      ? await supabase.from('opportunities').update(payload).eq('id', row.id)
      : await supabase.from('opportunities').insert(payload);
    if (error) return toast.error(t(errorKey(error)));
    toast.success(t('common.saved'));
    await queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    onDone();
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2" noValidate>
      <Field label={t('fields.title')} htmlFor="o-title" error={form.formState.errors.title && t('validation.required')} className="sm:col-span-2">
        <Input id="o-title" {...form.register('title')} />
      </Field>
      <Field label={t('fields.description')} htmlFor="o-desc" className="sm:col-span-2">
        <Textarea id="o-desc" {...form.register('description')} />
      </Field>
      <Field label={t('fields.interest')} htmlFor="o-kind">
        <Select id="o-kind" {...form.register('kind')}>
          <option value="">—</option>
          {INTEREST_KINDS.map((k) => <option key={k} value={k}>{t(`interest.${k}`)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.sector')} htmlFor="o-sector">
        <Select id="o-sector" {...form.register('sector_id')}>
          <option value="">—</option>
          {sectors?.map((s) => <option key={s.id} value={s.id}>{pick(s, 'name', i18n.language as Lang)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.targetCountry')} htmlFor="o-country">
        <Select id="o-country" {...form.register('target_country')}>
          <option value="">—</option>
          {COUNTRIES.map((c) => <option key={c} value={c}>{t(`country.${c}`)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.institution')} htmlFor="o-inst" hint={t('gestao.institutionHint')}>
        <Select id="o-inst" {...form.register('institution_id')}>
          <option value="">—</option>
          {institutions?.map((i) => <option key={i.id} value={i.id}>{i.acronym}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.expiresAt')} htmlFor="o-exp">
        <Input id="o-exp" type="date" {...form.register('expires_at')} />
      </Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <Checkbox {...form.register('is_published')} /> {t('fields.published')}
      </label>
      <Button type="submit" className="sm:col-span-2">{t('common.save')}</Button>
    </form>
  );
}

export function GestaoOpportunitiesPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const [editing, setEditing] = React.useState<Tables<'opportunities'> | null | undefined>(undefined);
  const list = useQuery({
    queryKey: ['opportunities', 'all'],
    queryFn: async () => {
      const { data, error } = await supabase.from('opportunities').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('opportunities').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['opportunities'] }),
    onError: (e) => toast.error(t(errorKey(e))),
  });

  return (
    <div>
      <PageHeader title={t('gestao.opportunities')} actions={<Button onClick={() => setEditing(null)}><Plus aria-hidden /> {t('gestao.newOpportunity')}</Button>} />
      {list.isPending ? <Spinner /> : list.error ? <ErrorState error={list.error} /> : list.data.length === 0 ? (
        <EmptyState>{t('panel.opportunities.none')}</EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.data.map((o) => (
            <li key={o.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-4 transition-shadow hover:shadow-md">
              <div>
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {o.title}
                  <Badge variant={o.is_published ? 'green' : 'default'}>{o.is_published ? t('gestao.published') : t('gestao.draft')}</Badge>
                </p>
                {o.expires_at && <p className="text-xs text-slate-500">{t('panel.opportunities.until', { date: formatDate(o.expires_at, i18n.language) })}</p>}
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" aria-label={t('common.edit')} onClick={() => setEditing(o)}><Pencil aria-hidden /></Button>
                <Button variant="ghost" size="icon" aria-label={t('common.delete')} onClick={() => window.confirm(t('common.confirmDelete')) && remove.mutate(o.id)}>
                  <Trash2 aria-hidden className="text-red-700" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== undefined} onOpenChange={(o) => !o && setEditing(undefined)}>
        {editing !== undefined && (
          <DialogContent title={editing ? t('common.edit') : t('gestao.newOpportunity')}>
            <OpportunityEditor row={editing} onDone={() => setEditing(undefined)} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

// ------------------------------------------------------------------ conexões

type AdminConnection = Tables<'connection_requests'> & {
  from: Pick<Tables<'companies'>, 'id' | 'name' | 'trade_name' | 'country'> | null;
  to: Pick<Tables<'companies'>, 'id' | 'name' | 'trade_name' | 'country'> | null;
};

export function GestaoConnectionsPage() {
  const { t, i18n } = useTranslation();
  const [status, setStatus] = React.useState('');
  const list = useQuery({
    queryKey: ['gestao', 'connections', status],
    queryFn: async () => {
      let q = supabase.from('connection_requests').select(CONNECTION_SELECT);
      if (status) q = q.eq('status', status as Enums<'connection_status'>);
      const { data, error } = await q.order('created_at', { ascending: false }).limit(500);
      if (error) throw error;
      return data as unknown as AdminConnection[];
    },
  });

  const name = (c: AdminConnection['from']) =>
    c ? (
      <Link to={`/gestao/empresas/${c.id}`} className="inline-flex items-center gap-1.5 text-brand-blue hover:underline">
        <Flag country={c.country} /> {c.trade_name || c.name}
      </Link>
    ) : '—';

  return (
    <div>
      <PageHeader title={t('gestao.connections')} subtitle={t('gestao.connectionsHelp')} />
      <Select aria-label={t('fields.status')} className="mb-4 max-w-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">{t('common.all')}</option>
        {(['enviado', 'aceito', 'recusado'] as const).map((s) => <option key={s} value={s}>{t(`connection.${s}`)}</option>)}
      </Select>
      {list.isPending ? <Spinner /> : list.error ? <ErrorState error={list.error} /> : list.data.length === 0 ? (
        <EmptyState>{t('panel.connections.none')}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">{t('gestao.from')}</th>
                <th className="p-3">{t('gestao.to')}</th>
                <th className="p-3">{t('fields.status')}</th>
                <th className="p-3">{t('gestao.date')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.data.map((r) => (
                <tr key={r.id}>
                  <td className="p-3">{name(r.from)}</td>
                  <td className="p-3">{name(r.to)}</td>
                  <td className="p-3"><Badge variant={r.status === 'aceito' ? 'green' : r.status === 'recusado' ? 'red' : 'default'}>{t(`connection.${r.status}`)}</Badge></td>
                  <td className="p-3 text-slate-600">{formatDate(r.created_at, i18n.language)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
