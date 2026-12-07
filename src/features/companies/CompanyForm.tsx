import * as React from 'react';
import { Link } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Search, Upload } from 'lucide-react';
import { Field } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/input';
import { CompanyLogo } from './CompanyCard';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { callApi } from '@/lib/api';
import { BR_STATES, COMPANY_SIZES, COUNTRIES, uploadLogo, useSectors } from '@/lib/queries';
import { emptyToNull, errorKey } from '@/lib/utils';
import { formatCnpj, isValidCnpj, isValidIndianId } from '@/lib/validators';
import { pick, type Lang } from '@/i18n';
import type { Tables, TablesInsert } from '@/lib/database.types';

type Mode = 'owner' | 'staff';

function buildSchema(mode: Mode, needsConsent: boolean) {
  return z
    .object({
      name: z.string().trim().min(2),
      trade_name: z.string().trim(),
      country: z.enum(['BR', 'IN']),
      state: z.string().trim(),
      city: z.string().trim(),
      tax_id: z.string().trim(),
      sector_id: z.string(),
      size: z.string(),
      description: z.string().trim().max(3000),
      description_en: z.string().trim().max(3000),
      website: z.string().trim().max(300),
      wants_zpe: z.boolean(),
      accept: z.boolean(),
    })
    .superRefine((v, ctx) => {
      // Empresa que se cadastra precisa informar o documento; a gestão pode mapear sem ele.
      if (mode === 'owner' && !v.tax_id) ctx.addIssue({ code: 'custom', path: ['tax_id'], message: 'required' });
      if (v.tax_id && v.country === 'BR' && !isValidCnpj(v.tax_id))
        ctx.addIssue({ code: 'custom', path: ['tax_id'], message: 'cnpj' });
      if (v.tax_id && v.country === 'IN' && !isValidIndianId(v.tax_id))
        ctx.addIssue({ code: 'custom', path: ['tax_id'], message: 'indianId' });
      if (!v.sector_id) ctx.addIssue({ code: 'custom', path: ['sector_id'], message: 'required' });
      if (needsConsent && !v.accept) ctx.addIssue({ code: 'custom', path: ['accept'], message: 'accept' });
    });
}

type FormValues = z.infer<ReturnType<typeof buildSchema>>;

function toForm(c: Tables<'companies'> | null | undefined): FormValues {
  return {
    name: c?.name ?? '',
    trade_name: c?.trade_name ?? '',
    country: c?.country ?? 'BR',
    state: c?.state ?? '',
    city: c?.city ?? '',
    tax_id: c?.tax_id ?? '',
    sector_id: c?.sector_id ?? '',
    size: c?.size ?? '',
    description: c?.description ?? '',
    description_en: c?.description_en ?? '',
    website: c?.website ?? '',
    wants_zpe: c?.wants_zpe ?? false,
    accept: !!c?.terms_accepted_at,
  };
}

export function LogoUploader({ company, onChange }: { company: Tables<'companies'>; onChange: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = React.useState(false);
  const inputId = `logo-${company.id}`;

  async function handle(file: File | undefined) {
    if (!file) return;
    if (file.size > 1024 * 1024) return toast.error(t('company.logoTooBig'));
    setBusy(true);
    try {
      const url = await uploadLogo(company.id, file);
      const { error } = await supabase.from('companies').update({ logo_url: url }).eq('id', company.id);
      if (error) throw error;
      toast.success(t('common.saved'));
      onChange();
    } catch (e) {
      toast.error(t(errorKey(e)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <CompanyLogo url={company.logo_url} name={company.name} size={64} />
      <div>
        <label htmlFor={inputId} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
          <Upload className="size-4" aria-hidden /> {busy ? t('common.saving') : t('company.uploadLogo')}
        </label>
        <input id={inputId} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy}
          onChange={(e) => void handle(e.target.files?.[0])} />
        <p className="mt-1 text-xs text-slate-500">{t('company.logoHint')}</p>
      </div>
    </div>
  );
}

export function CompanyForm({
  company,
  mode,
  onSaved,
}: {
  company?: Tables<'companies'> | null;
  mode: Mode;
  onSaved?: (company: Tables<'companies'>) => void;
}) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: sectors } = useSectors();
  const needsConsent = mode === 'owner' && !company?.terms_accepted_at;
  const schema = React.useMemo(() => buildSchema(mode, needsConsent), [mode, needsConsent]);
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toForm(company) });
  const { register, setValue, formState, control } = form;
  const errors = formState.errors;
  const country = useWatch({ control, name: 'country' });

  React.useEffect(() => {
    form.reset(toForm(company));
  }, [company, form]);

  const errorText = (key: keyof FormValues) => {
    const msg = errors[key]?.message;
    if (!msg) return undefined;
    return t(`validation.${['cnpj', 'indianId', 'accept'].includes(msg) ? msg : 'required'}`);
  };

  async function lookupCnpj() {
    const cnpj = form.getValues('tax_id').replace(/\D/g, '');
    if (!isValidCnpj(cnpj)) return toast.error(t('validation.cnpj'));
    try {
      const data = await callApi<{ razao_social?: string; nome_fantasia?: string; municipio?: string; uf?: string }>(`cnpj/${cnpj}`);
      if (data.razao_social) setValue('name', data.razao_social);
      if (data.nome_fantasia) setValue('trade_name', data.nome_fantasia);
      if (data.municipio) setValue('city', data.municipio);
      if (data.uf) setValue('state', data.uf);
      toast.success(t('gestao.cnpjFound'));
    } catch (e) {
      toast.error(t(errorKey(e)));
    }
  }

  const onSubmit = form.handleSubmit(async (values) => {
    const { accept, ...rest } = values;
    const payload = emptyToNull({
      ...rest,
      tax_id: values.country === 'BR' && values.tax_id ? formatCnpj(values.tax_id) : values.tax_id.toUpperCase(),
    }) as unknown as TablesInsert<'companies'>;
    if (mode === 'owner' && accept && !company?.terms_accepted_at) payload.terms_accepted_at = new Date().toISOString();

    try {
      let saved: Tables<'companies'>;
      if (company) {
        const { data, error } = await supabase.from('companies').update(payload).eq('id', company.id).select().single();
        if (error) throw error;
        saved = data;
      } else {
        const insert: TablesInsert<'companies'> = mode === 'owner' ? { ...payload, owner_id: user!.id, status: 'pendente' as const, source: 'cadastro' as const } : { ...payload, owner_id: null };
        const { data, error } = await supabase.from('companies').insert(insert).select().single();
        if (error) throw error;
        saved = data;
      }
      toast.success(t('common.saved'));
      if (company && company.status === 'verificada' && saved.status === 'pendente') {
        toast.info(t('company.backToReview'));
      }
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      await queryClient.invalidateQueries({ queryKey: ['company', saved.id] });
      await queryClient.invalidateQueries({ queryKey: ['gestao'] });
      onSaved?.(saved);
    } catch (e) {
      toast.error(t(errorKey(e)));
    }
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label={t('fields.name')} htmlFor="c-name" error={errorText('name')} className="sm:col-span-2">
        <Input id="c-name" aria-invalid={!!errors.name} {...register('name')} />
      </Field>
      <Field label={t('fields.tradeName')} htmlFor="c-trade">
        <Input id="c-trade" {...register('trade_name')} />
      </Field>
      <Field label={t('fields.country')} htmlFor="c-country">
        <Select id="c-country" {...register('country')}>
          {COUNTRIES.map((c) => <option key={c} value={c}>{t(`country.${c}`)}</option>)}
        </Select>
      </Field>
      <Field
        label={country === 'BR' ? t('fields.cnpj') : t('fields.indianId')}
        htmlFor="c-tax"
        error={errorText('tax_id')}
        hint={company?.status === 'verificada' ? t('company.identityHint') : undefined}
      >
        <div className="flex gap-2">
          <Input id="c-tax" aria-invalid={!!errors.tax_id} {...register('tax_id')} />
          {mode === 'staff' && country === 'BR' && (
            <Button variant="outline" onClick={() => void lookupCnpj()} aria-label={t('gestao.cnpjLookup')}>
              <Search aria-hidden />
            </Button>
          )}
        </div>
      </Field>
      <Field label={t('fields.sector')} htmlFor="c-sector" error={errorText('sector_id')}>
        <Select id="c-sector" aria-invalid={!!errors.sector_id} {...register('sector_id')}>
          <option value="">{t('common.select')}</option>
          {sectors?.map((s) => <option key={s.id} value={s.id}>{pick(s, 'name', i18n.language as Lang)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.state')} htmlFor="c-state">
        {country === 'BR' ? (
          <Select id="c-state" {...register('state')}>
            <option value="">{t('common.select')}</option>
            {BR_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        ) : (
          <Input id="c-state" {...register('state')} />
        )}
      </Field>
      <Field label={t('fields.city')} htmlFor="c-city">
        <Input id="c-city" {...register('city')} />
      </Field>
      <Field label={t('fields.size')} htmlFor="c-size">
        <Select id="c-size" {...register('size')}>
          <option value="">{t('common.select')}</option>
          {COMPANY_SIZES.map((s) => <option key={s} value={s}>{t(`size.${s}`)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.website')} htmlFor="c-site">
        <Input id="c-site" type="url" inputMode="url" placeholder="https://" {...register('website')} />
      </Field>
      <Field label={t('fields.descriptionPt')} htmlFor="c-desc" className="sm:col-span-2">
        <Textarea id="c-desc" {...register('description')} />
      </Field>
      <Field label={t('fields.descriptionEn')} htmlFor="c-desc-en" hint={t('company.englishHint')} className="sm:col-span-2">
        <Textarea id="c-desc-en" lang="en" {...register('description_en')} />
      </Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <Checkbox {...register('wants_zpe')} /> {t('fields.wantsZpe')}
      </label>
      {needsConsent && (
        <div className="sm:col-span-2">
          <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
            <Checkbox className="mt-0.5" {...register('accept')} />
            <span>
              {t('company.consent')} <Link to="/privacidade" target="_blank" className="text-brand-blue underline">{t('footer.privacy')}</Link>
            </span>
          </label>
          {errors.accept && <p role="alert" className="mt-1 text-xs text-red-700">{t('validation.accept')}</p>}
        </div>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? t('common.saving') : t('common.save')}
        </Button>
      </div>
    </form>
  );
}
