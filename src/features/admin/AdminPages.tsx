import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { EmptyState, ErrorState, Field, PageHeader, Spinner } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, Select, Textarea } from '@/components/ui/input';
import { useAuth } from '@/features/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { callApi } from '@/lib/api';
import { useInstitutions } from '@/lib/queries';
import { errorKey } from '@/lib/utils';
import type { Enums, Tables } from '@/lib/database.types';

// ------------------------------------------------------------------ usuários

function InviteDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: institutions } = useInstitutions();
  const [values, setValues] = React.useState({ email: '', full_name: '', role: 'gestao', institution_id: '' });
  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  const invite = useMutation({
    mutationFn: () => callApi('admin/invite', { body: { ...values, institution_id: values.institution_id || null } }),
    onSuccess: async () => {
      toast.success(t('admin.invited'));
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      onClose();
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); invite.mutate(); }}>
      <Field label={t('fields.fullName')} htmlFor="inv-name"><Input id="inv-name" required value={values.full_name} onChange={set('full_name')} /></Field>
      <Field label={t('fields.email')} htmlFor="inv-email"><Input id="inv-email" type="email" required value={values.email} onChange={set('email')} /></Field>
      <Field label={t('fields.role')} htmlFor="inv-role">
        <Select id="inv-role" value={values.role} onChange={set('role')}>
          <option value="gestao">{t('role.gestao')}</option>
          <option value="admin">{t('role.admin')}</option>
        </Select>
      </Field>
      <Field label={t('fields.institution')} htmlFor="inv-inst">
        <Select id="inv-inst" required={values.role === 'gestao'} value={values.institution_id} onChange={set('institution_id')}>
          <option value="">—</option>
          {institutions?.map((i) => <option key={i.id} value={i.id}>{i.acronym} · {i.name}</option>)}
        </Select>
      </Field>
      <Button type="submit" disabled={invite.isPending}>{t('admin.sendInvite')}</Button>
    </form>
  );
}

function RoleEditor({ profile, onClose }: { profile: Tables<'profiles'>; onClose: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: institutions } = useInstitutions();
  const [role, setRole] = React.useState<Enums<'user_role'>>(profile.role);
  const [institution, setInstitution] = React.useState(profile.institution_id ?? '');

  const save = useMutation({
    mutationFn: () => callApi('admin/set-role', { body: { user_id: profile.id, role, institution_id: institution || null } }),
    onSuccess: async () => {
      toast.success(t('common.saved'));
      await queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      onClose();
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });

  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <Field label={t('fields.role')} htmlFor="r-role">
        <Select id="r-role" value={role} onChange={(e) => setRole(e.target.value as Enums<'user_role'>)}>
          {(['empresa', 'gestao', 'admin'] as const).map((r) => <option key={r} value={r}>{t(`role.${r}`)}</option>)}
        </Select>
      </Field>
      <Field label={t('fields.institution')} htmlFor="r-inst" hint={t('admin.institutionRequired')}>
        <Select id="r-inst" required={role === 'gestao'} value={institution} onChange={(e) => setInstitution(e.target.value)}>
          <option value="">—</option>
          {institutions?.map((i) => <option key={i.id} value={i.id}>{i.acronym}</option>)}
        </Select>
      </Field>
      <Button type="submit" disabled={save.isPending}>{t('common.save')}</Button>
    </form>
  );
}

export function AdminUsersPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: institutions } = useInstitutions();
  const [inviting, setInviting] = React.useState(false);
  const [editing, setEditing] = React.useState<Tables<'profiles'> | null>(null);
  const [search, setSearch] = React.useState('');
  const list = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const rows = list.data?.filter((p) =>
    [p.email, p.full_name].some((v) => v?.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <div>
      <PageHeader title={t('admin.users')} actions={<Button onClick={() => setInviting(true)}><UserPlus aria-hidden /> {t('admin.invite')}</Button>} />
      <Input type="search" className="mb-4 max-w-sm" aria-label={t('directory.search')} placeholder={t('admin.searchUsers')} value={search} onChange={(e) => setSearch(e.target.value)} />
      {list.isPending ? <Spinner /> : list.error ? <ErrorState error={list.error} /> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">{t('fields.fullName')}</th>
                <th className="p-3">{t('fields.email')}</th>
                <th className="p-3">{t('fields.role')}</th>
                <th className="p-3">{t('fields.institution')}</th>
                <th className="p-3"><span className="sr-only">{t('common.actions')}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows?.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-medium">{p.full_name}</td>
                  <td className="p-3 text-slate-600">{p.email}</td>
                  <td className="p-3"><Badge variant={p.role === 'admin' ? 'orange' : p.role === 'gestao' ? 'blue' : 'default'}>{t(`role.${p.role}`)}</Badge></td>
                  <td className="p-3 text-slate-600">{institutions?.find((i) => i.id === p.institution_id)?.acronym ?? '—'}</td>
                  <td className="p-3 text-right">
                    {p.id !== user?.id && (
                      <Button variant="outline" size="sm" onClick={() => setEditing(p)}><Pencil aria-hidden /> {t('admin.changeRole')}</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Dialog open={inviting} onOpenChange={setInviting}>
        {inviting && <DialogContent title={t('admin.invite')} description={t('admin.inviteHelp')}><InviteDialog onClose={() => setInviting(false)} /></DialogContent>}
      </Dialog>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && <DialogContent title={t('admin.changeRole')} description={editing.email ?? ''}><RoleEditor profile={editing} onClose={() => setEditing(null)} /></DialogContent>}
      </Dialog>
    </div>
  );
}

// ------------------------------------------------------------------ cadastros simples

type FieldDef = { name: string; label: string; type?: 'text' | 'textarea' | 'number' | 'url'; required?: boolean; createOnly?: boolean };
type SimpleTableName = 'institutions' | 'sectors' | 'zpe_benefits' | 'site_texts';

function SimpleCrud({
  table,
  title,
  pk,
  fields,
  columns,
  orderBy,
  help,
}: {
  table: SimpleTableName;
  title: string;
  pk: 'id' | 'key';
  fields: FieldDef[];
  columns: string[];
  orderBy: string;
  help?: string;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [editing, setEditing] = React.useState<Record<string, unknown> | null | undefined>(undefined);
  const key = [table];

  const list = useQuery({
    queryKey: ['admin', table],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select('*').order(orderBy);
      if (error) throw error;
      return data as unknown as Record<string, unknown>[];
    },
  });

  // Tabelas de conteúdo têm formatos diferentes; os campos vêm da definição acima.
  const untyped = () => supabase.from(table) as unknown as {
    insert: (v: unknown) => Promise<{ error: unknown }>;
    update: (v: unknown) => { eq: (c: string, v: unknown) => Promise<{ error: unknown }> };
    delete: () => { eq: (c: string, v: unknown) => Promise<{ error: unknown }> };
  };

  const done = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', table] });
    await queryClient.invalidateQueries({ queryKey: key });
  };

  const save = useMutation({
    mutationFn: async (values: Record<string, unknown>) => {
      const { error } = editing ? await untyped().update(values).eq(pk, editing[pk]) : await untyped().insert(values);
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t('common.saved'));
      setEditing(undefined);
      await done();
    },
    onError: (e) => toast.error(t(errorKey(e))),
  });

  const remove = useMutation({
    mutationFn: async (id: unknown) => {
      const { error } = await untyped().delete().eq(pk, id);
      if (error) throw error;
    },
    onSuccess: done,
    onError: (e) => toast.error(t(errorKey(e))),
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const values: Record<string, unknown> = {};
    for (const f of fields) {
      if (editing && f.createOnly) continue;
      const raw = String(data.get(f.name) ?? '').trim();
      values[f.name] = f.type === 'number' ? Number(raw || 0) : raw || null;
    }
    save.mutate(values);
  }

  return (
    <div>
      <PageHeader title={title} subtitle={help} actions={<Button onClick={() => setEditing(null)}><Plus aria-hidden /> {t('common.add')}</Button>} />
      {list.isPending ? <Spinner /> : list.error ? <ErrorState error={list.error} /> : list.data.length === 0 ? (
        <EmptyState>{t('common.emptyList')}</EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.data.map((row) => (
            <li key={String(row[pk])} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/90 p-4 transition-shadow hover:shadow-md text-sm">
              <div className="min-w-0">
                {columns.map((c, i) => (
                  <p key={c} className={i === 0 ? 'font-medium' : 'line-clamp-2 text-slate-600'}>{String(row[c] ?? '')}</p>
                ))}
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" aria-label={t('common.edit')} onClick={() => setEditing(row)}><Pencil aria-hidden /></Button>
                <Button variant="ghost" size="icon" aria-label={t('common.delete')} onClick={() => window.confirm(t('common.confirmDelete')) && remove.mutate(row[pk])}>
                  <Trash2 aria-hidden className="text-red-700" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={editing !== undefined} onOpenChange={(o) => !o && setEditing(undefined)}>
        {editing !== undefined && (
          <DialogContent title={editing ? t('common.edit') : t('common.add')}>
            <form className="flex flex-col gap-3" onSubmit={submit}>
              {fields.map((f) => {
                const id = `f-${table}-${f.name}`;
                const value = editing?.[f.name];
                const disabled = !!editing && f.createOnly;
                return (
                  <Field key={f.name} label={f.label} htmlFor={id}>
                    {f.type === 'textarea' ? (
                      <Textarea id={id} name={f.name} required={f.required} defaultValue={String(value ?? '')} />
                    ) : (
                      <Input id={id} name={f.name} type={f.type ?? 'text'} required={f.required} disabled={disabled} defaultValue={String(value ?? '')} />
                    )}
                  </Field>
                );
              })}
              <Button type="submit" disabled={save.isPending}>{t('common.save')}</Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

export function AdminInstitutionsPage() {
  const { t } = useTranslation();
  return (
    <SimpleCrud
      table="institutions"
      title={t('admin.institutions')}
      pk="id"
      orderBy="sort_order"
      columns={['acronym', 'name']}
      fields={[
        { name: 'acronym', label: t('fields.acronym'), required: true },
        { name: 'name', label: t('fields.name'), required: true },
        { name: 'website', label: t('fields.website'), type: 'url' },
        { name: 'logo_url', label: t('fields.logoUrl'), type: 'url' },
        { name: 'sort_order', label: t('fields.sortOrder'), type: 'number' },
      ]}
    />
  );
}

export function AdminSectorsPage() {
  const { t } = useTranslation();
  return (
    <SimpleCrud
      table="sectors"
      title={t('admin.sectors')}
      pk="id"
      orderBy="sort_order"
      columns={['name_pt', 'name_en']}
      fields={[
        { name: 'id', label: t('fields.slug'), required: true, createOnly: true },
        { name: 'name_pt', label: t('fields.namePt'), required: true },
        { name: 'name_en', label: t('fields.nameEn'), required: true },
        { name: 'sort_order', label: t('fields.sortOrder'), type: 'number' },
      ]}
    />
  );
}

export function AdminZpePage() {
  const { t } = useTranslation();
  return (
    <SimpleCrud
      table="zpe_benefits"
      title={t('admin.zpe')}
      help={t('admin.zpeHelp')}
      pk="id"
      orderBy="sort_order"
      columns={['title_pt', 'body_pt']}
      fields={[
        { name: 'title_pt', label: t('fields.titlePt'), required: true },
        { name: 'title_en', label: t('fields.titleEn'), required: true },
        { name: 'body_pt', label: t('fields.bodyPt'), type: 'textarea', required: true },
        { name: 'body_en', label: t('fields.bodyEn'), type: 'textarea', required: true },
        { name: 'icon', label: t('fields.icon') },
        { name: 'sort_order', label: t('fields.sortOrder'), type: 'number' },
      ]}
    />
  );
}

export function AdminTextsPage() {
  const { t } = useTranslation();
  return (
    <SimpleCrud
      table="site_texts"
      title={t('admin.texts')}
      help={t('admin.textsHelp')}
      pk="key"
      orderBy="key"
      columns={['key', 'value_pt']}
      fields={[
        { name: 'key', label: t('fields.key'), required: true, createOnly: true },
        { name: 'value_pt', label: t('fields.valuePt'), type: 'textarea', required: true },
        { name: 'value_en', label: t('fields.valueEn'), type: 'textarea', required: true },
      ]}
    />
  );
}

export function AdminAuditPage() {
  const { t, i18n } = useTranslation();
  const list = useQuery({
    queryKey: ['admin', 'audit'],
    queryFn: async () => {
      const [log, profiles] = await Promise.all([
        supabase.from('audit_log').select('*').order('created_at', { ascending: false }).limit(300),
        supabase.from('profiles').select('id, email, full_name'),
      ]);
      if (log.error) throw log.error;
      if (profiles.error) throw profiles.error;
      return { log: log.data, people: new Map(profiles.data.map((p) => [p.id, p.full_name || p.email])) };
    },
  });
  return (
    <div>
      <PageHeader title={t('admin.audit')} />
      {list.isPending ? <Spinner /> : list.error ? <ErrorState error={list.error} /> : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">{t('gestao.date')}</th>
                <th className="p-3">{t('admin.actor')}</th>
                <th className="p-3">{t('admin.action')}</th>
                <th className="p-3">{t('admin.details')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {list.data.log.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap p-3 text-slate-600">{new Date(r.created_at).toLocaleString(i18n.language === 'en' ? 'en-IN' : 'pt-BR')}</td>
                  <td className="p-3">{r.actor_id ? list.data.people.get(r.actor_id) ?? r.actor_id : t('admin.system')}</td>
                  <td className="p-3"><Badge>{r.action}</Badge></td>
                  <td className="p-3"><pre className="max-w-md overflow-x-auto whitespace-pre-wrap break-all text-xs text-slate-600">{JSON.stringify(r.payload)}</pre></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
