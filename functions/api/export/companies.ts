// GET /api/export/companies — CSV com empresas e contato principal (gestão e admin).
import { adminClient, audit, getCaller, handle, requireRole, type Env } from '../../_lib/supabase';

type Row = {
  id: string;
  name: string;
  trade_name: string | null;
  country: string;
  state: string | null;
  city: string | null;
  tax_id: string | null;
  sector_id: string | null;
  size: string | null;
  website: string | null;
  wants_zpe: boolean;
  status: string;
  source: string;
  verified_at: string | null;
  created_at: string;
  products: { kind: string }[];
  interests: { kind: string }[];
  contacts: { name: string; email: string | null; phone: string | null; whatsapp: string | null; is_primary: boolean }[];
};

/** Escapa para CSV e neutraliza fórmulas (=, +, -, @) que o Excel executaria. */
function cell(value: unknown) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export const onRequestGet: PagesFunction<Env> = ({ request, env }) =>
  handle(async () => {
    const admin = adminClient(env);
    const caller = await getCaller(request, admin);
    requireRole(caller, ['admin', 'gestao']);

    const { data, error } = await admin
      .from('companies')
      .select('*, products(kind), interests(kind), contacts(name, email, phone, whatsapp, is_primary)')
      .order('name');
    if (error) throw error;

    const header = [
      'id', 'razao_social', 'nome_fantasia', 'pais', 'estado', 'cidade', 'documento', 'setor', 'porte',
      'site', 'quer_zpe', 'status', 'origem', 'verificada_em', 'criada_em', 'ofertas', 'demandas',
      'interesses', 'contato', 'email', 'telefone', 'whatsapp',
    ];
    const lines = (data as Row[]).map((c) => {
      const contact = c.contacts.find((x) => x.is_primary) ?? c.contacts[0];
      return [
        c.id, c.name, c.trade_name, c.country, c.state, c.city, c.tax_id, c.sector_id, c.size, c.website,
        c.wants_zpe ? 'sim' : 'nao', c.status, c.source, c.verified_at, c.created_at,
        c.products.filter((p) => p.kind === 'oferta').length,
        c.products.filter((p) => p.kind === 'demanda').length,
        [...new Set(c.interests.map((i) => i.kind))].join('; '),
        contact?.name, contact?.email, contact?.phone, contact?.whatsapp,
      ].map(cell).join(';');
    });

    await audit(admin, caller.user.id, 'export.companies', 'companies', null, { rows: lines.length });

    // BOM + ponto e vírgula: abre direto no Excel em português.
    const csv = '\uFEFF' + [header.map(cell).join(';'), ...lines].join('\r\n');
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="empresas.csv"',
        'Cache-Control': 'no-store',
      },
    });
  });
