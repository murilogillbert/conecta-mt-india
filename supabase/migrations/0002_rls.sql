-- Conecta MT–Índia · 0002 · funções auxiliares, permissões e Row Level Security

-- ---------------------------------------------------------------------------
-- Funções auxiliares usadas nas policies.
-- São security definer para ler profiles/companies sem cair em recursão de RLS.
-- (Não usar o nome current_role: é palavra reservada do Postgres.)
-- ---------------------------------------------------------------------------

create function public.auth_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.auth_role() in ('admin', 'gestao'), false)
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.auth_role() = 'admin', false)
$$;

create function public.my_company_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.companies where owner_id = auth.uid()
$$;

create function public.owns_company(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.companies where id = target and owner_id = auth.uid())
$$;

create function public.company_is_verified(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.companies where id = target and status = 'verificada')
$$;

-- Contatos: dono, gestão, ou empresa verificada com conexão aceita com a empresa alvo.
-- Empresas mapeadas (sem dono) não aceitam conexões, então seus contatos só aparecem para a gestão.
create function public.can_see_contacts(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff()
      or public.owns_company(target)
      or exists (
        select 1
        from public.connection_requests cr
        join public.companies mine on mine.owner_id = auth.uid() and mine.status = 'verificada'
        where cr.status = 'aceito'
          and (
            (cr.from_company = mine.id and cr.to_company = target)
            or (cr.to_company = mine.id and cr.from_company = target)
          )
      )
$$;

revoke execute on function public.auth_role, public.is_staff, public.is_admin, public.my_company_id,
  public.owns_company, public.company_is_verified, public.can_see_contacts from public;
grant execute on function public.auth_role, public.is_staff, public.is_admin, public.my_company_id,
  public.owns_company, public.company_is_verified, public.can_see_contacts to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Grants explícitos (o RLS abaixo decide as linhas).
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on public.institutions, public.sectors, public.companies, public.products,
  public.interests, public.opportunities, public.zpe_benefits, public.site_texts to anon;
grant select, insert, update, delete on public.institutions, public.sectors, public.companies,
  public.products, public.interests, public.contacts, public.opportunities,
  public.connection_requests, public.zpe_benefits, public.site_texts to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.audit_log to authenticated;

-- ---------------------------------------------------------------------------
-- RLS em todas as tabelas
-- ---------------------------------------------------------------------------

alter table public.institutions enable row level security;
alter table public.profiles enable row level security;
alter table public.sectors enable row level security;
alter table public.companies enable row level security;
alter table public.products enable row level security;
alter table public.interests enable row level security;
alter table public.contacts enable row level security;
alter table public.opportunities enable row level security;
alter table public.connection_requests enable row level security;
alter table public.zpe_benefits enable row level security;
alter table public.site_texts enable row level security;
alter table public.audit_log enable row level security;

-- institutions, sectors, zpe_benefits, site_texts: leitura pública, escrita do admin
create policy "public read" on public.institutions for select using (true);
create policy "admin write" on public.institutions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "public read" on public.sectors for select using (true);
create policy "admin write" on public.sectors for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "public read" on public.zpe_benefits for select using (true);
create policy "admin write" on public.zpe_benefits for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "public read" on public.site_texts for select using (true);
create policy "admin write" on public.site_texts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- profiles: cada um lê e edita o próprio; staff lê todos; admin edita todos.
-- role e institution_id são protegidos por trigger (0003).
create policy "self or staff read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
create policy "self or admin update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- companies
create policy "public read verified" on public.companies for select
  using (status = 'verificada' or owner_id = auth.uid() or public.is_staff());
create policy "owner insert" on public.companies for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pendente' and source = 'cadastro');
create policy "staff insert" on public.companies for insert to authenticated
  with check (public.is_staff());
create policy "owner or staff update" on public.companies for update to authenticated
  using (owner_id = auth.uid() or public.is_staff())
  with check (owner_id = auth.uid() or public.is_staff());
create policy "owner or staff delete" on public.companies for delete to authenticated
  using (owner_id = auth.uid() or public.is_staff());

-- products e interests: visíveis quando a empresa é visível (o RLS de companies filtra a subconsulta)
create policy "read with company" on public.products for select
  using (exists (select 1 from public.companies c where c.id = company_id));
create policy "owner or staff write" on public.products for all to authenticated
  using (public.owns_company(company_id) or public.is_staff())
  with check (public.owns_company(company_id) or public.is_staff());

create policy "read with company" on public.interests for select
  using (exists (select 1 from public.companies c where c.id = company_id));
create policy "owner or staff write" on public.interests for all to authenticated
  using (public.owns_company(company_id) or public.is_staff())
  with check (public.owns_company(company_id) or public.is_staff());

-- contacts: nunca públicos
create policy "restricted read" on public.contacts for select to authenticated
  using (public.can_see_contacts(company_id));
create policy "owner or staff write" on public.contacts for all to authenticated
  using (public.owns_company(company_id) or public.is_staff())
  with check (public.owns_company(company_id) or public.is_staff());

-- opportunities: leitura pública quando publicadas e não vencidas; escrita da gestão
create policy "public read published" on public.opportunities for select
  using (
    (is_published and (expires_at is null or expires_at >= current_date))
    or public.is_staff()
  );
create policy "staff write" on public.opportunities for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- connection_requests: as duas empresas envolvidas e a gestão
create policy "parties or staff read" on public.connection_requests for select to authenticated
  using (public.owns_company(from_company) or public.owns_company(to_company) or public.is_staff());
-- Só empresa verificada pede conexão, e só para empresa verificada.
create policy "verified sender insert" on public.connection_requests for insert to authenticated
  with check (
    public.owns_company(from_company)
    and public.company_is_verified(from_company)
    and public.company_is_verified(to_company)
    and status = 'enviado'
  );
-- Quem recebe aceita ou recusa (a trigger impede outras mudanças).
create policy "receiver or staff update" on public.connection_requests for update to authenticated
  using (public.owns_company(to_company) or public.is_staff())
  with check (public.owns_company(to_company) or public.is_staff());
-- Quem enviou pode cancelar enquanto não houve resposta.
create policy "sender cancel or staff delete" on public.connection_requests for delete to authenticated
  using ((public.owns_company(from_company) and status = 'enviado') or public.is_staff());

-- audit_log: só o admin lê; inserção apenas por funções security definer
create policy "admin read" on public.audit_log for select to authenticated
  using (public.is_admin());
