-- Conecta MT–Índia · 0003 · triggers, auditoria e funções RPC
--
-- Convenção: "contexto confiável" = staff (admin/gestão) ou chamada sem usuário
-- (service role nas Pages Functions, SQL Editor). Visitantes anônimos não passam
-- pelas policies de escrita, então auth.uid() nulo só acontece nesses casos.

create function public.is_trusted_context() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is null or public.is_staff()
$$;

create function public.write_audit(p_action text, p_entity text, p_entity_id uuid, p_payload jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (actor_id, action, entity, entity_id, payload)
  values (auth.uid(), p_action, p_entity, p_entity_id, p_payload)
$$;
revoke execute on function public.write_audit from public, anon, authenticated;

create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

-- Cria o profile no signup. O papel é sempre 'empresa', mesmo que o metadata diga outra coisa.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, locale)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    case when new.raw_user_meta_data ->> 'locale' = 'en' then 'en' else 'pt' end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- role, institution_id e email só mudam pelo admin (ou service role).
create function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.institution_id := old.institution_id;
    new.email := old.email;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.profiles_guard();

create function public.profiles_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Chamadas via service role são registradas pelas próprias Functions, com o autor.
  if auth.uid() is not null
     and (new.role is distinct from old.role or new.institution_id is distinct from old.institution_id) then
    perform public.write_audit('profile.role', 'profiles', new.id, jsonb_build_object(
      'role', jsonb_build_object('old', old.role, 'new', new.role),
      'institution_id', jsonb_build_object('old', old.institution_id, 'new', new.institution_id)
    ));
  end if;
  return null;
end $$;
create trigger profiles_audit after update on public.profiles
  for each row execute function public.profiles_audit();

-- ---------------------------------------------------------------------------
-- companies
-- ---------------------------------------------------------------------------

create function public.companies_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  trusted boolean := public.is_trusted_context();
begin
  if tg_op = 'INSERT' then
    if not trusted then
      new.owner_id := auth.uid();
      new.status := 'pendente';
      new.source := 'cadastro';
      new.verified_by := null;
      new.verified_institution_id := null;
      new.verified_at := null;
      new.rejection_reason := null;
      -- Empresa já mapeada pela gestão: a empresa real precisa pedir a transferência.
      if public.normalize_tax_id(new.tax_id) is not null and exists (
        select 1 from public.companies c
        where c.country = new.country
          and c.tax_id_norm = public.normalize_tax_id(new.tax_id)
          and c.owner_id is null
      ) then
        raise exception 'tax_id_mapped' using hint = 'Empresa já cadastrada pela gestão.';
      end if;
    elsif new.owner_id is null then
      new.source := 'mapeada';
    end if;
  else
    if not trusted then
      new.owner_id := old.owner_id;
      new.source := old.source;
      new.verified_by := old.verified_by;
      new.verified_institution_id := old.verified_institution_id;
      new.verified_at := old.verified_at;
      new.rejection_reason := old.rejection_reason;
      -- Mudou a identidade da empresa: volta para a fila de verificação.
      if new.name is distinct from old.name
         or new.country is distinct from old.country
         or public.normalize_tax_id(new.tax_id) is distinct from public.normalize_tax_id(old.tax_id) then
        new.status := 'pendente';
      else
        new.status := old.status;
      end if;
    end if;
    new.updated_at := now();
  end if;

  -- Registro de quem verificou ou rejeitou.
  if (tg_op = 'INSERT' and new.status <> 'pendente')
     or (tg_op = 'UPDATE' and new.status is distinct from old.status) then
    if new.status = 'pendente' then
      new.verified_by := null;
      new.verified_institution_id := null;
      new.verified_at := null;
      new.rejection_reason := null;
    else
      if new.status = 'rejeitada' and coalesce(trim(new.rejection_reason), '') = '' then
        raise exception 'rejection_reason_required';
      end if;
      if new.status = 'verificada' then
        new.rejection_reason := null;
      end if;
      new.verified_by := auth.uid();
      new.verified_institution_id := (select p.institution_id from public.profiles p where p.id = auth.uid());
      new.verified_at := now();
    end if;
  end if;

  return new;
end $$;
create trigger companies_guard before insert or update on public.companies
  for each row execute function public.companies_guard();

-- Auditoria: mudanças de status e de dono sempre; demais edições quando feitas pela gestão.
create function public.companies_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  diff jsonb;
  act text;
begin
  if tg_op = 'INSERT' then
    if public.is_staff() then
      perform public.write_audit('company.create', 'companies', new.id,
        jsonb_build_object('name', new.name, 'source', new.source, 'status', new.status));
    end if;
    return null;
  elsif tg_op = 'DELETE' then
    perform public.write_audit('company.delete', 'companies', old.id,
      jsonb_build_object('name', old.name, 'country', old.country));
    return null;
  end if;

  select jsonb_object_agg(n.key, jsonb_build_object('old', to_jsonb(old) -> n.key, 'new', n.value))
    into diff
  from jsonb_each(to_jsonb(new)) n
  where n.key not in ('updated_at', 'tax_id_norm')
    and (to_jsonb(old) -> n.key) is distinct from n.value;

  if diff is null then
    return null;
  end if;

  act := case
    when new.status is distinct from old.status then 'company.status'
    when new.owner_id is distinct from old.owner_id then 'company.owner'
    when public.is_staff() then 'company.update'
  end;

  if act is not null then
    perform public.write_audit(act, 'companies', new.id, diff);
  end if;
  return null;
end $$;
create trigger companies_audit after insert or update or delete on public.companies
  for each row execute function public.companies_audit();

-- ---------------------------------------------------------------------------
-- connection_requests
-- ---------------------------------------------------------------------------

create function public.connections_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'enviado';
    new.responded_at := null;
    new.created_at := now();
    return new;
  end if;

  if not public.is_trusted_context() then
    new.from_company := old.from_company;
    new.to_company := old.to_company;
    new.message := old.message;
    new.created_at := old.created_at;
    if old.status <> 'enviado' and new.status is distinct from old.status then
      raise exception 'connection_already_answered';
    end if;
  end if;

  if new.status is distinct from old.status then
    new.responded_at := case when new.status = 'enviado' then null else now() end;
  end if;
  return new;
end $$;
create trigger connections_guard before insert or update on public.connection_requests
  for each row execute function public.connections_guard();

-- ---------------------------------------------------------------------------
-- opportunities e site_texts
-- ---------------------------------------------------------------------------

create function public.opportunities_defaults() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    new.created_by := auth.uid();
    if new.institution_id is null then
      new.institution_id := (select p.institution_id from public.profiles p where p.id = auth.uid());
    end if;
  end if;
  return new;
end $$;
create trigger opportunities_defaults before insert on public.opportunities
  for each row execute function public.opportunities_defaults();

create trigger site_texts_updated_at before update on public.site_texts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------

-- Números da home. Só conta registros de empresas verificadas.
create function public.public_stats() returns jsonb
language sql stable security definer set search_path = '' as $$
  with verified as (
    select id, country from public.companies where status = 'verificada'
  )
  select jsonb_build_object(
    'companies_br', (select count(*) from verified where country = 'BR'),
    'companies_in', (select count(*) from verified where country = 'IN'),
    'offers', (select count(*) from public.products p join verified v on v.id = p.company_id where p.kind = 'oferta'),
    'demands', (select count(*) from public.products p join verified v on v.id = p.company_id where p.kind = 'demanda'),
    'interests', (select count(*) from public.interests i join verified v on v.id = i.company_id),
    'interests_by_kind', (
      select coalesce(jsonb_object_agg(kind, total), '{}'::jsonb)
      from (
        select i.kind, count(*) as total
        from public.interests i join verified v on v.id = i.company_id
        group by i.kind
      ) s
    )
  )
$$;
grant execute on function public.public_stats to anon, authenticated;

-- Indicadores do painel da gestão.
create function public.gestao_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'forbidden';
  end if;
  return jsonb_build_object(
    'by_status', (select coalesce(jsonb_object_agg(status, total), '{}'::jsonb)
                  from (select status, count(*) total from public.companies group by status) s),
    'by_country', (select coalesce(jsonb_object_agg(country, total), '{}'::jsonb)
                   from (select country, count(*) total from public.companies group by country) s),
    'by_source', (select coalesce(jsonb_object_agg(source, total), '{}'::jsonb)
                  from (select source, count(*) total from public.companies group by source) s),
    'connections', (select coalesce(jsonb_object_agg(status, total), '{}'::jsonb)
                    from (select status, count(*) total from public.connection_requests group by status) s)
  );
end $$;
grant execute on function public.gestao_stats to authenticated;

-- Parceiros sugeridos: empresas verificadas do outro país com produto de tipo oposto
-- no mesmo setor ou código HS, com peso extra para interesses compatíveis.
-- p_local_only = true: fornecedores de MT com oferta para as demandas da empresa.
-- security invoker: o RLS continua valendo.
create function public.suggest_partners(p_company_id uuid, p_local_only boolean default false)
returns table (
  company_id uuid,
  name text,
  trade_name text,
  country public.country_code,
  state text,
  city text,
  sector_id text,
  logo_url text,
  score int,
  matched_products text[]
)
language sql stable security invoker set search_path = '' as $$
  with me as (
    select c.id, c.country, c.sector_id from public.companies c where c.id = p_company_id
  ),
  candidates as (
    select c.* from public.companies c cross join me
    where c.status = 'verificada'
      and c.id <> me.id
      and case when p_local_only then c.country = 'BR' and c.state = 'MT'
               else c.country <> me.country end
  ),
  product_matches as (
    select q.company_id, q.name,
      case
        when p.hs_code is not null and q.hs_code is not null
             and left(p.hs_code, 4) = left(q.hs_code, 4) then 3
        when p.sector_id is not null and p.sector_id = q.sector_id then 2
        else 0
      end as pts
    from public.products p
    join public.products q on q.kind <> p.kind
    join candidates c on c.id = q.company_id
    where p.company_id = p_company_id
      and (not p_local_only or (p.kind = 'demanda' and q.kind = 'oferta'))
  ),
  product_score as (
    select company_id, sum(pts)::int as pts, array_agg(distinct name) as matched
    from product_matches where pts > 0 group by company_id
  ),
  pairs (a, b) as (
    values ('investimento', 'investimento'), ('joint_venture', 'joint_venture'),
           ('importacao', 'exportacao'), ('exportacao', 'importacao'),
           ('distribuicao', 'exportacao'), ('exportacao', 'distribuicao'),
           ('tecnologia', 'tecnologia'),
           ('instalacao_zpe', 'investimento'), ('investimento', 'instalacao_zpe')
  ),
  interest_score as (
    select theirs.company_id, (count(*) * 2)::int as pts
    from public.interests mine
    join pairs on pairs.a = mine.kind::text
    join public.interests theirs on theirs.kind::text = pairs.b
    join candidates c on c.id = theirs.company_id
    where mine.company_id = p_company_id
    group by theirs.company_id
  )
  select c.id, c.name, c.trade_name, c.country, c.state, c.city, c.sector_id, c.logo_url,
    (coalesce(ps.pts, 0) + coalesce(isc.pts, 0)
      + case when c.sector_id is not null and c.sector_id = me.sector_id then 1 else 0 end)::int as score,
    coalesce(ps.matched, '{}'::text[]) as matched_products
  from candidates c
  cross join me
  left join product_score ps on ps.company_id = c.id
  left join interest_score isc on isc.company_id = c.id
  where case when p_local_only then coalesce(ps.pts, 0) > 0
             else coalesce(ps.pts, 0) + coalesce(isc.pts, 0) > 0 end
  order by score desc, c.name
  limit 30
$$;
grant execute on function public.suggest_partners to authenticated;

-- Transfere uma empresa mapeada para a conta da empresa real (gestão).
create function public.transfer_company(p_company_id uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
begin
  if not public.is_staff() then
    raise exception 'forbidden';
  end if;
  select id into target from public.profiles where lower(email) = lower(trim(p_email));
  if target is null then
    raise exception 'user_not_found';
  end if;
  if exists (select 1 from public.companies where owner_id = target) then
    raise exception 'user_has_company';
  end if;
  update public.companies set owner_id = target where id = p_company_id;
end $$;
grant execute on function public.transfer_company to authenticated;
