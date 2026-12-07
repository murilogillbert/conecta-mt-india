import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { EmptyState, ErrorState, Field, Spinner } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/input';
import { supabase } from '@/lib/supabase';
import { INTEREST_KINDS, PRODUCT_KINDS, useSectorName, useSectors } from '@/lib/queries';
import { emptyToNull, errorKey } from '@/lib/utils';
import { pick, type Lang } from '@/i18n';
import type { Tables } from '@/lib/database.types';

type ChildTable = 'products' | 'interests' | 'contacts';

// O client tipado não aceita união de tabelas; os valores são validados pelo zod de cada formulário.
type UntypedTable = {
  select: (c: string) => {
    eq: (c: string, v: string) => { order: (c: string) => Promise<{ data: unknown; error: unknown }> };
  };
  insert: (v: unknown) => Promise<{ error: unknown }>;
  update: (v: unknown) => { eq: (c: string, v: string) => Promise<{ error: unknown }> };
  delete: () => { eq: (c: string, v: string) => Promise<{ error: unknown }> };
};
const untyped = (table: ChildTable) => supabase.from(table) as unknown as UntypedTable;

/** Lista + criação/edição/exclusão dos registros filhos de uma empresa. */
function useChildCrud<T extends ChildTable>(table: T, companyId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const key = [table, 'manage', companyId];

  const list = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await untyped(table).select('*').eq('company_id', companyId).order('created_at');
      if (error) throw error;
      return data as unknown as Tables<T>[];
    },
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: key });
    await queryClient.invalidateQueries({ queryKey: ['company', companyId] });
    await queryClient.invalidateQueries({ queryKey: ['contacts', companyId] });
  };

  const save = useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: Record<string, unknown> }) => {
      const row = { ...emptyToNull(values), company_id: companyId };
      const q = untyped(table);
      const { error } = id ? await q.update(row).eq('id', id) : await q.insert(row);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t('common.saved'));
      await invalidate();
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await untyped(table).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t('common.deleted'));
      await invalidate();
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });

  return { list, save, remove };
}

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 gap-1">
      <Button variant="ghost" size="icon" onClick={onEdit} aria-label={t('common.edit')}><Pencil aria-hidden /></Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => window.confirm(t('common.confirmDelete')) && onDelete()}
        aria-label={t('common.delete')}
      >
        <Trash2 aria-hidden className="text-red-700" />
      </Button>
    </div>
  );
}

function ManagerShell<R extends { id: string }>({
  title,
  addLabel,
  list,
  renderRow,
  renderForm,
}: {
  title: string;
  addLabel: string;
  list: UseQueryResult<R[]>;
  renderRow: (row: R, edit: () => void) => React.ReactNode;
  renderForm: (row: R | null, close: () => void) => React.ReactNode;
}) {
  const { t } = useTranslation();
  const [editing, setEditing] = React.useState<R | null | undefined>(undefined);
  const close = () => setEditing(undefined);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button onClick={() => setEditing(null)}><Plus aria-hidden /> {addLabel}</Button>
      </div>
      {list.isPending ? <Spinner /> : list.error ? <ErrorState error={list.error} /> : list.data?.length ? (
        <ul className="flex flex-col gap-2">{list.data.map((r) => <li key={r.id}>{renderRow(r, () => setEditing(r))}</li>)}</ul>
      ) : (
        <EmptyState>{t('common.emptyList')}</EmptyState>
      )}
      <Dialog open={editing !== undefined} onOpenChange={(o) => !o && close()}>
        {editing !== undefined && (
          <DialogContent title={editing ? t('common.edit') : addLabel}>{renderForm(editing, close)}</DialogContent>
        )}
      </Dialog>
    </div>
  );
}

const rowClass = 'flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-4 transition-shadow hover:shadow-md';

// ---------------------------------------------------------------- produtos

const productSchema = z.object({
  kind: z.enum(['oferta', 'demanda']),
  name: z.string().trim().min(2),
  description: z.string().trim().max(2000),
  hs_code: z.string().trim().regex(/^(\d{2,10})?$/),
  sector_id: z.string(),
  volume: z.string().trim(),
  unit: z.string().trim(),
  frequency: z.string().trim(),
});

export function ProductsManager({ companyId, defaultSector }: { companyId: string; defaultSector?: string | null }) {
  const { t, i18n } = useTranslation();
  const { list, save, remove } = useChildCrud('products', companyId);
  const { data: sectors } = useSectors();
  const sectorName = useSectorName();

  return (
    <ManagerShell<Tables<'products'>>
      title={t('panel.products.title')}
      addLabel={t('panel.products.add')}
      list={list}
      renderRow={(p, edit) => (
        <div className={rowClass}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={p.kind === 'oferta' ? 'green' : 'orange'}>{t(`productKind.${p.kind}`)}</Badge>
              <span className="font-medium">{p.name}</span>
              {p.hs_code && <Badge variant="blue">HS {p.hs_code}</Badge>}
              {p.sector_id && <Badge>{sectorName(p.sector_id)}</Badge>}
            </div>
            {p.description && <p className="mt-1 text-sm text-slate-600">{p.description}</p>}
          </div>
          <RowActions onEdit={edit} onDelete={() => remove.mutate(p.id)} />
        </div>
      )}
      renderForm={(row, close) => (
        <ProductForm
          row={row}
          defaultSector={defaultSector}
          sectors={sectors ?? []}
          lang={i18n.language as Lang}
          onSubmit={(values) => save.mutate({ id: row?.id, values }, { onSuccess: close })}
        />
      )}
    />
  );
}

function ProductForm({ row, defaultSector, sectors, lang, onSubmit }: {
  row: Tables<'products'> | null;
  defaultSector?: string | null;
  sectors: Tables<'sectors'>[];
  lang: Lang;
  onSubmit: (v: z.infer<typeof productSchema>) => void;
}) {
  const { t } = useTranslation();
  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      kind: row?.kind ?? 'oferta',
      name: row?.name ?? '',
      description: row?.description ?? '',
      hs_code: row?.hs_code ?? '',
      sector_id: row?.sector_id ?? defaultSector ?? '',
      volume: row?.volume ?? '',
      unit: row?.unit ?? '',
      frequency: row?.frequency ?? '',
    },
  });
  const e = form.formState.errors;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2" noValidate>
      <Field label={t('fields.kind')} htmlFor="p-kind">
        <Select id="p-kind" {...form.register('kind')}>
          {PRODUCT_KINDS.map((k) => <option key={k} value={k}>{t(`productKind.${k}`)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.sector')} htmlFor="p-sector">
        <Select id="p-sector" {...form.register('sector_id')}>
          <option value="">{t('common.select')}</option>
          {sectors.map((s) => <option key={s.id} value={s.id}>{pick(s, 'name', lang)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.productName')} htmlFor="p-name" error={e.name && t('validation.required')} className="sm:col-span-2">
        <Input id="p-name" aria-invalid={!!e.name} {...form.register('name')} />
      </Field>
      <Field label={t('fields.hsCode')} htmlFor="p-hs" hint={t('panel.products.hsHint')} error={e.hs_code && t('validation.hs')}>
        <Input id="p-hs" inputMode="numeric" aria-invalid={!!e.hs_code} {...form.register('hs_code')} />
      </Field>
      <Field label={t('fields.volume')} htmlFor="p-volume">
        <Input id="p-volume" {...form.register('volume')} />
      </Field>
      <Field label={t('fields.unit')} htmlFor="p-unit">
        <Input id="p-unit" placeholder="t, kg, un" {...form.register('unit')} />
      </Field>
      <Field label={t('fields.frequency')} htmlFor="p-freq">
        <Input id="p-freq" placeholder={t('panel.products.frequencyPlaceholder')} {...form.register('frequency')} />
      </Field>
      <Field label={t('fields.description')} htmlFor="p-desc" className="sm:col-span-2">
        <Textarea id="p-desc" rows={3} {...form.register('description')} />
      </Field>
      <Button type="submit" className="sm:col-span-2">{t('common.save')}</Button>
    </form>
  );
}

// ---------------------------------------------------------------- interesses

const interestSchema = z.object({
  kind: z.enum(INTEREST_KINDS as [Tables<'interests'>['kind'], ...Tables<'interests'>['kind'][]]),
  description: z.string().trim().max(2000),
  ticket_range: z.string().trim().max(100),
});

export function InterestsManager({ companyId }: { companyId: string }) {
  const { t } = useTranslation();
  const { list, save, remove } = useChildCrud('interests', companyId);
  return (
    <ManagerShell<Tables<'interests'>>
      title={t('panel.interests.title')}
      addLabel={t('panel.interests.add')}
      list={list}
      renderRow={(i, edit) => (
        <div className={rowClass}>
          <div>
            <Badge variant="blue">{t(`interest.${i.kind}`)}</Badge>
            {i.description && <p className="mt-1 text-sm text-slate-700">{i.description}</p>}
            {i.ticket_range && <p className="text-xs text-slate-600">{t('fields.ticketRange')}: {i.ticket_range}</p>}
          </div>
          <RowActions onEdit={edit} onDelete={() => remove.mutate(i.id)} />
        </div>
      )}
      renderForm={(row, close) => <InterestForm row={row} onSubmit={(values) => save.mutate({ id: row?.id, values }, { onSuccess: close })} />}
    />
  );
}

function InterestForm({ row, onSubmit }: { row: Tables<'interests'> | null; onSubmit: (v: z.infer<typeof interestSchema>) => void }) {
  const { t } = useTranslation();
  const form = useForm<z.infer<typeof interestSchema>>({
    resolver: zodResolver(interestSchema),
    defaultValues: { kind: row?.kind ?? 'investimento', description: row?.description ?? '', ticket_range: row?.ticket_range ?? '' },
  });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-3" noValidate>
      <Field label={t('fields.interest')} htmlFor="i-kind">
        <Select id="i-kind" {...form.register('kind')}>
          {INTEREST_KINDS.map((k) => <option key={k} value={k}>{t(`interest.${k}`)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.description')} htmlFor="i-desc">
        <Textarea id="i-desc" rows={3} {...form.register('description')} />
      </Field>
      <Field label={t('fields.ticketRange')} htmlFor="i-ticket" hint={t('panel.interests.ticketHint')}>
        <Input id="i-ticket" {...form.register('ticket_range')} />
      </Field>
      <Button type="submit">{t('common.save')}</Button>
    </form>
  );
}

// ---------------------------------------------------------------- contatos

const contactSchema = z
  .object({
    name: z.string().trim().min(2),
    position: z.string().trim(),
    email: z.union([z.literal(''), z.string().trim().email()]),
    phone: z.string().trim().max(30),
    whatsapp: z.string().trim().max(30),
    languages: z.string().trim(),
    is_primary: z.boolean(),
  })
  .refine((v) => v.email || v.phone || v.whatsapp, { path: ['email'], message: 'channel' });

export function ContactsManager({ companyId }: { companyId: string }) {
  const { t } = useTranslation();
  const { list, save, remove } = useChildCrud('contacts', companyId);
  return (
    <>
      <p className="mb-4 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-brand-blue">{t('panel.contacts.privacy')}</p>
      <ManagerShell<Tables<'contacts'>>
        title={t('panel.contacts.title')}
        addLabel={t('panel.contacts.add')}
        list={list}
        renderRow={(c, edit) => (
          <div className={rowClass}>
            <div className="text-sm">
              <p className="flex items-center gap-2 font-medium">
                {c.name} {c.is_primary && <Badge variant="blue">{t('contacts.primary')}</Badge>}
              </p>
              <p className="text-slate-600">{[c.position, c.email, c.phone, c.whatsapp && `WhatsApp ${c.whatsapp}`].filter(Boolean).join(' · ')}</p>
            </div>
            <RowActions onEdit={edit} onDelete={() => remove.mutate(c.id)} />
          </div>
        )}
        renderForm={(row, close) => (
          <ContactForm
            row={row}
            onSubmit={(v) =>
              save.mutate(
                {
                  id: row?.id,
                  values: { ...v, languages: v.languages.split(',').map((s) => s.trim()).filter(Boolean) },
                },
                { onSuccess: close },
              )
            }
          />
        )}
      />
    </>
  );
}

function ContactForm({ row, onSubmit }: { row: Tables<'contacts'> | null; onSubmit: (v: z.infer<typeof contactSchema>) => void }) {
  const { t } = useTranslation();
  const form = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: row?.name ?? '',
      position: row?.position ?? '',
      email: row?.email ?? '',
      phone: row?.phone ?? '',
      whatsapp: row?.whatsapp ?? '',
      languages: row?.languages.join(', ') ?? '',
      is_primary: row?.is_primary ?? false,
    },
  });
  const e = form.formState.errors;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2" noValidate>
      <Field label={t('fields.contactName')} htmlFor="ct-name" error={e.name && t('validation.required')}>
        <Input id="ct-name" aria-invalid={!!e.name} {...form.register('name')} />
      </Field>
      <Field label={t('fields.position')} htmlFor="ct-pos">
        <Input id="ct-pos" {...form.register('position')} />
      </Field>
      <Field label={t('fields.email')} htmlFor="ct-email" error={e.email && t(e.email.message === 'channel' ? 'validation.channel' : 'validation.email')}>
        <Input id="ct-email" type="email" aria-invalid={!!e.email} {...form.register('email')} />
      </Field>
      <Field label={t('fields.phone')} htmlFor="ct-phone">
        <Input id="ct-phone" type="tel" {...form.register('phone')} />
      </Field>
      <Field label={t('fields.whatsapp')} htmlFor="ct-wa" hint={t('panel.contacts.whatsappHint')}>
        <Input id="ct-wa" type="tel" {...form.register('whatsapp')} />
      </Field>
      <Field label={t('fields.languages')} htmlFor="ct-lang" hint={t('panel.contacts.languagesHint')}>
        <Input id="ct-lang" {...form.register('languages')} />
      </Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <Checkbox {...form.register('is_primary')} /> {t('fields.isPrimary')}
      </label>
      <Button type="submit" className="sm:col-span-2">{t('common.save')}</Button>
    </form>
  );
}
