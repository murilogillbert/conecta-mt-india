import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Container } from '@/app/layouts';
import { EmptyState, ErrorState, PageHeader, Spinner } from '@/components/common';
import { Checkbox, Input, Label, Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { CompanyCard } from './CompanyCard';
import { supabase } from '@/lib/supabase';
import { BR_STATES, COUNTRIES, INTEREST_KINDS, useSectors } from '@/lib/queries';
import { pick, type Lang } from '@/i18n';
import type { Enums, Tables } from '@/lib/database.types';

const LIMIT = 100;

/** Remove caracteres com significado na sintaxe de filtros do PostgREST. */
export function sanitizeSearch(value: string) {
  return value.replace(/[,()*%\\.:]/g, ' ').trim();
}

export function CompaniesPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { data: sectors } = useSectors();

  const filters = {
    q: params.get('q') ?? '',
    country: params.get('pais') ?? '',
    sector: params.get('setor') ?? '',
    state: params.get('estado') ?? '',
    interest: params.get('interesse') ?? '',
    zpe: params.get('zpe') === '1',
  };

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const { data, isPending, error } = useQuery({
    queryKey: ['companies', 'directory', filters],
    queryFn: async () => {
      const columns =
        'id, name, trade_name, country, state, city, sector_id, logo_url, status, wants_zpe, description, description_en';
      let q = supabase
        .from('companies')
        .select(filters.interest ? `${columns}, interests!inner(kind)` : columns, { count: 'exact' })
        .eq('status', 'verificada');
      if (filters.country) q = q.eq('country', filters.country as Enums<'country_code'>);
      if (filters.sector) q = q.eq('sector_id', filters.sector);
      if (filters.state) q = q.eq('state', filters.state);
      if (filters.zpe) q = q.eq('wants_zpe', true);
      if (filters.interest) q = q.eq('interests.kind', filters.interest as Enums<'interest_kind'>);
      const search = sanitizeSearch(filters.q);
      if (search) q = q.or(`name.ilike.*${search}*,trade_name.ilike.*${search}*`);
      const { data, error, count } = await q.order('name').range(0, LIMIT - 1);
      if (error) throw error;
      return { rows: data as unknown as Tables<'companies'>[], count: count ?? 0 };
    },
  });

  return (
    <Container>
      <PageHeader title={t('directory.title')} subtitle={t('directory.subtitle')} />
      <form
        role="search"
        className="glass animate-fade-up mb-6 grid gap-3 rounded-2xl border border-white/80 p-4 shadow-lg shadow-blue-950/5 sm:grid-cols-2 lg:grid-cols-6"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="flex flex-col gap-1.5 lg:col-span-2">
          <Label htmlFor="f-q">{t('directory.search')}</Label>
          <Input id="f-q" type="search" defaultValue={filters.q} placeholder={t('directory.searchPlaceholder')}
            onChange={(e) => setFilter('q', e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="f-country">{t('fields.country')}</Label>
          <Select id="f-country" value={filters.country} onChange={(e) => setFilter('pais', e.target.value)}>
            <option value="">{t('common.all')}</option>
            {COUNTRIES.map((c) => <option key={c} value={c}>{t(`country.${c}`)}</option>)}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="f-sector">{t('fields.sector')}</Label>
          <Select id="f-sector" value={filters.sector} onChange={(e) => setFilter('setor', e.target.value)}>
            <option value="">{t('common.all')}</option>
            {sectors?.map((s) => <option key={s.id} value={s.id}>{pick(s, 'name', i18n.language as Lang)}</option>)}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="f-state">{t('fields.state')}</Label>
          <Select id="f-state" value={filters.state} onChange={(e) => setFilter('estado', e.target.value)}>
            <option value="">{t('common.all')}</option>
            {BR_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="f-interest">{t('fields.interest')}</Label>
          <Select id="f-interest" value={filters.interest} onChange={(e) => setFilter('interesse', e.target.value)}>
            <option value="">{t('common.all')}</option>
            {INTEREST_KINDS.map((k) => <option key={k} value={k}>{t(`interest.${k}`)}</option>)}
          </Select>
        </div>
        <div className="flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-6">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={filters.zpe} onChange={(e) => setFilter('zpe', e.target.checked ? '1' : '')} />
            {t('directory.wantsZpe')}
          </label>
          <Button variant="ghost" size="sm" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
            {t('common.clearFilters')}
          </Button>
        </div>
      </form>

      {isPending ? <Spinner /> : error ? <ErrorState error={error} /> : data.rows.length === 0 ? (
        <EmptyState>{t('directory.empty')}</EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-600" aria-live="polite">
            {t('directory.count', { count: data.count })}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.rows.map((c) => <CompanyCard key={c.id} company={c} />)}
          </div>
        </>
      )}
    </Container>
  );
}
