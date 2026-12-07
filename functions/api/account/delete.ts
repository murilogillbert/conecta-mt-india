// POST /api/account/delete — o próprio usuário exclui a conta e os dados da empresa (LGPD).
// A exclusão em auth.users apaga em cascata: profile, empresa, produtos, interesses,
// contatos e pedidos de conexão. Os logos no Storage são removidos antes.
import { adminClient, audit, getCaller, handle, HttpError, json, readJson, type Env } from '../../_lib/supabase';

export const onRequestPost: PagesFunction<Env> = ({ request, env }) =>
  handle(async () => {
    const admin = adminClient(env);
    const caller = await getCaller(request, admin);
    const body = await readJson<{ confirm?: boolean }>(request);
    if (body.confirm !== true) throw new HttpError(400, 'confirmation_required');

    const { data: company } = await admin
      .from('companies')
      .select('id, name')
      .eq('owner_id', caller.user.id)
      .maybeSingle();

    if (company) {
      const { data: files } = await admin.storage.from('logos').list(company.id);
      if (files?.length) {
        await admin.storage.from('logos').remove(files.map((f) => `${company.id}/${f.name}`));
      }
    }

    const { error } = await admin.auth.admin.deleteUser(caller.user.id);
    if (error) throw new HttpError(500, 'delete_failed');

    // Sem dados pessoais no log: só o identificador e o nome da empresa.
    await audit(admin, caller.user.id, 'account.delete', 'profiles', caller.user.id, {
      company_id: company?.id ?? null,
      company_name: company?.name ?? null,
    });
    return json({ ok: true });
  });
