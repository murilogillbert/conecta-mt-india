import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Container } from '@/app/layouts';
import { EmptyState, ErrorState, PageHeader, Spinner } from '@/components/common';
import { Input, Label, Select } from '@/components/ui/input';
import { ProductRow, type ProductWithCompany } from './ProductRow';
import { sanitizeSearch } from '@/features/companies/CompaniesPage';
import { supabase } from '@/lib/supabase';
import { COUNTRIES, PRODUCT_KINDS, useSectors } from '@/lib/queries';
import { pick, type Lang } from '@/i18n';
import type { Enums } from '@/lib/database.types';

export function ProductsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { data: sectors } = useSectors();
  const filters = {
    kind: params.get('tipo') ?? '',
    sector: params.get('setor') ?? '',
    hs: (params.get('hs') ?? '').replace(/\D/g, ''),
    country: params.get('pais') ?? '',
    q: params.get('q') ?? '',
  };

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const { data, isPending, error } = useQuery({
    queryKey: ['products', 'showcase', filters],
    queryFn: async () => {
      let q = supabase
        .from('products')
        .select('*, company:companies!inner(id, name, trade_name, country, status)')
        .eq('company.status', 'verificada');
      if (filters.kind) q = q.eq('kind', filters.kind as Enums<'product_kind'>);
      if (filters.sector) q = q.eq('sector_id', filters.sector);
      if (filters.hs) q = q.like('hs_code', `${filters.hs}%`);
      if (filters.country) q = q.eq('company.country', filters.country as Enums<'country_code'>);
      const search = sanitizeSearch(filters.q);
      if (search) q = q.ilike('name', `%${search}%`);
      const { data, error } = await q.order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return data as unknown as ProductWithCompany[];
    },
  });

  return (
    <Container>
      <PageHeader title={t('showcase.title')} subtitle={t('showcase.subtitle')} />
      <form role="search" onSubmit={(e) => e.preventDefault()} className="mb-6 grid gap-3 rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-q">{t('directory.search')}</Label>
          <Input id="p-q" type="search" defaultValue={filters.q} onChange={(e) => setFilter('q', e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-kind">{t('fields.kind')}</Label>
          <Select id="p-kind" value={filters.kind} onChange={(e) => setFilter('tipo', e.target.value)}>
            <option value="">{t('common.all')}</option>
            {PRODUCT_KINDS.map((k) => <option key={k} value={k}>{t(`productKind.${k}`)}</option>)}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-sector">{t('fields.sector')}</Label>
          <Select id="p-sector" value={filters.sector} onChange={(e) => setFilter('setor', e.target.value)}>
            <option value="">{t('common.all')}</option>
            {sectors?.map((s) => <option key={s.id} value={s.id}>{pick(s, 'name', i18n.language as Lang)}</option>)}
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-hs">{t('fields.hsCode')}</Label>
          <Input id="p-hs" inputMode="numeric" defaultValue={filters.hs} placeholder="1201" onChange={(e) => setFilter('hs', e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="p-country">{t('fields.country')}</Label>
          <Select id="p-country" value={filters.country} onChange={(e) => setFilter('pais', e.target.value)}>
            <option value="">{t('common.all')}</option>
            {COUNTRIES.map((c) => <option key={c} value={c}>{t(`country.${c}`)}</option>)}
          </Select>
        </div>
      </form>
      {isPending ? <Spinner /> : error ? <ErrorState error={error} /> : data.length === 0 ? (
        <EmptyState>{t('showcase.empty')}</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm px-5">
          {data.map((p) => <ProductRow key={p.id} product={p} showKind />)}
        </ul>
      )}
    </Container>
  );
}
