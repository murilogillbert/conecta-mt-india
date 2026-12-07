// Utilitários das Pages Functions. Este arquivo não exporta onRequest, então não vira rota.
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

export type Env = {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
};

export type Role = 'admin' | 'gestao' | 'empresa';
export type Caller = { user: User; role: Role; institutionId: string | null };

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Client com a service role: ignora o RLS. Só usar depois de checar o papel de quem chama. */
export function adminClient(env: Env): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new HttpError(500, 'server_not_configured');
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Valida o JWT do Supabase enviado pelo navegador e carrega o papel do usuário. */
export async function getCaller(request: Request, admin: SupabaseClient): Promise<Caller> {
  const header = request.headers.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'unauthorized');

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, 'unauthorized');

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('role, institution_id')
    .eq('id', data.user.id)
    .single();
  if (profileError || !profile) throw new HttpError(403, 'forbidden');

  return { user: data.user, role: profile.role as Role, institutionId: profile.institution_id };
}

export function requireRole(caller: Caller, roles: Role[]) {
  if (!roles.includes(caller.role)) throw new HttpError(403, 'forbidden');
}

export async function audit(
  admin: SupabaseClient,
  actorId: string,
  action: string,
  entity: string,
  entityId: string | null,
  payload: Record<string, unknown>,
) {
  await admin.from('audit_log').insert({ actor_id: actorId, action, entity, entity_id: entityId, payload });
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/** Envolve o handler: converte HttpError em JSON e esconde detalhes de erros inesperados. */
export function handle(fn: () => Promise<Response>): Promise<Response> {
  return fn().catch((e: unknown) => {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'internal_error' }, 500);
  });
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new HttpError(400, 'invalid_json');
  }
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
