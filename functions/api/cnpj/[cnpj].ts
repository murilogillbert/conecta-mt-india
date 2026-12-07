// GET /api/cnpj/:cnpj — consulta CNPJ na BrasilAPI para apoiar a verificação (gestão e admin).
import { adminClient, getCaller, handle, HttpError, json, requireRole, type Env } from '../../_lib/supabase';

type BrasilApiCnpj = {
  cnpj?: string;
  razao_social?: string;
  nome_fantasia?: string;
  descricao_situacao_cadastral?: string;
  data_inicio_atividade?: string;
  cnae_fiscal_descricao?: string;
  municipio?: string;
  uf?: string;
};

export const onRequestGet: PagesFunction<Env, 'cnpj'> = ({ request, env, params }) =>
  handle(async () => {
    const admin = adminClient(env);
    const caller = await getCaller(request, admin);
    requireRole(caller, ['admin', 'gestao']);

    const cnpj = String(params.cnpj ?? '').replace(/\D/g, '');
    if (cnpj.length !== 14) throw new HttpError(400, 'invalid_cnpj');

    const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'conecta-mt-india' },
    });
    if (res.status === 404) throw new HttpError(404, 'cnpj_not_found');
    if (!res.ok) throw new HttpError(502, 'cnpj_lookup_failed');

    const d = (await res.json()) as BrasilApiCnpj;
    // Devolve só o necessário para a verificação.
    return json({
      cnpj: d.cnpj,
      razao_social: d.razao_social,
      nome_fantasia: d.nome_fantasia,
      situacao: d.descricao_situacao_cadastral,
      inicio_atividade: d.data_inicio_atividade,
      atividade: d.cnae_fiscal_descricao,
      municipio: d.municipio,
      uf: d.uf,
    });
  });
