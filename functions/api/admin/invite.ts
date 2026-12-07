// POST /api/admin/invite — convida um usuário da gestão ou um admin (só admin).
import { adminClient, audit, EMAIL_RE, getCaller, handle, HttpError, json, readJson, requireRole, UUID_RE, type Env } from '../../_lib/supabase';

type Body = { email?: string; full_name?: string; role?: string; institution_id?: string | null };

export const onRequestPost: PagesFunction<Env> = ({ request, env }) =>
  handle(async () => {
    const admin = adminClient(env);
    const caller = await getCaller(request, admin);
    requireRole(caller, ['admin']);

    const body = await readJson<Body>(request);
    const email = body.email?.trim().toLowerCase() ?? '';
    const fullName = body.full_name?.trim().slice(0, 200) ?? '';
    const role = body.role;
    const institutionId = body.institution_id || null;

    if (!EMAIL_RE.test(email)) throw new HttpError(400, 'invalid_email');
    if (role !== 'gestao' && role !== 'admin') throw new HttpError(400, 'invalid_role');
    if (role === 'gestao' && !institutionId) throw new HttpError(400, 'institution_required');
    if (institutionId && !UUID_RE.test(institutionId)) throw new HttpError(400, 'invalid_institution');

    const origin = new URL(request.url).origin;
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: fullName },
      redirectTo: `${origin}/redefinir-senha`,
    });
    if (error || !data.user) {
      const exists = /already/i.test(error?.message ?? '');
      throw new HttpError(exists ? 409 : 400, exists ? 'already_registered' : 'invite_failed');
    }

    // O profile é criado pela trigger do banco; aqui só definimos papel e instituição.
    const { error: updateError } = await admin
      .from('profiles')
      .update({ role, institution_id: institutionId, full_name: fullName || null })
      .eq('id', data.user.id);
    if (updateError) throw new HttpError(500, 'profile_update_failed');

    await audit(admin, caller.user.id, 'user.invite', 'profiles', data.user.id, { email, role, institution_id: institutionId });
    return json({ id: data.user.id });
  });
