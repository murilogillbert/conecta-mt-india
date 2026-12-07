// POST /api/admin/set-role — altera papel e instituição de um usuário (só admin).
import { adminClient, audit, getCaller, handle, HttpError, json, readJson, requireRole, UUID_RE, type Env } from '../../_lib/supabase';

type Body = { user_id?: string; role?: string; institution_id?: string | null };
const ROLES = ['admin', 'gestao', 'empresa'];

export const onRequestPost: PagesFunction<Env> = ({ request, env }) =>
  handle(async () => {
    const admin = adminClient(env);
    const caller = await getCaller(request, admin);
    requireRole(caller, ['admin']);

    const body = await readJson<Body>(request);
    const userId = body.user_id ?? '';
    const role = body.role ?? '';
    const institutionId = body.institution_id || null;

    if (!UUID_RE.test(userId)) throw new HttpError(400, 'invalid_user');
    if (!ROLES.includes(role)) throw new HttpError(400, 'invalid_role');
    if (role === 'gestao' && !institutionId) throw new HttpError(400, 'institution_required');
    if (institutionId && !UUID_RE.test(institutionId)) throw new HttpError(400, 'invalid_institution');
    // Evita que o admin tire o próprio acesso por engano.
    if (userId === caller.user.id) throw new HttpError(400, 'cannot_change_self');

    const { data: before } = await admin.from('profiles').select('role, institution_id').eq('id', userId).single();
    if (!before) throw new HttpError(404, 'user_not_found');

    const { error } = await admin
      .from('profiles')
      .update({ role, institution_id: role === 'empresa' ? null : institutionId })
      .eq('id', userId);
    if (error) throw new HttpError(400, 'update_failed');

    await audit(admin, caller.user.id, 'profile.role', 'profiles', userId, {
      role: { old: before.role, new: role },
      institution_id: { old: before.institution_id, new: institutionId },
    });
    return json({ ok: true });
  });
