-- Conecta MT–Índia · 0001 · tipos e tabelas

create type public.user_role as enum ('admin', 'gestao', 'empresa');
create type public.company_status as enum ('pendente', 'verificada', 'rejeitada');
create type public.company_source as enum ('cadastro', 'mapeada');
create type public.company_size as enum ('micro', 'pequena', 'media', 'grande');
create type public.country_code as enum ('BR', 'IN');
create type public.product_kind as enum ('oferta', 'demanda');
create type public.interest_kind as enum (
  'investimento', 'joint_venture', 'importacao', 'exportacao',
  'instalacao_zpe', 'tecnologia', 'distribuicao'
);
create type public.connection_status as enum ('enviado', 'aceito', 'recusado');

-- Normaliza CNPJ, GSTIN ou CIN: só letras e números, em maiúsculas.
create function public.normalize_tax_id(value text) returns text
language sql immutable parallel safe as $$
  select nullif(upper(regexp_replace(coalesce(value, ''), '[^0-9A-Za-z]', '', 'g')), '')
$$;

create table public.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  acronym text not null unique,
  logo_url text,
  website text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text,
  role public.user_role not null default 'empresa',
  institution_id uuid references public.institutions on delete set null,
  locale text not null default 'pt' check (locale in ('pt', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gestao_requires_institution check (role <> 'gestao' or institution_id is not null)
);

create table public.sectors (
  id text primary key,
  name_pt text not null,
  name_en text not null,
  sort_order int not null default 0
);

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  -- Uma conta tem no máximo uma empresa. Nulo quando a empresa foi mapeada pela gestão.
  owner_id uuid unique references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 1),
  trade_name text,
  country public.country_code not null,
  state text,
  city text,
  tax_id text,
  tax_id_norm text generated always as (public.normalize_tax_id(tax_id)) stored,
  sector_id text references public.sectors on delete set null,
  size public.company_size,
  description text,
  description_en text,
  website text,
  logo_url text,
  wants_zpe boolean not null default false,
  status public.company_status not null default 'pendente',
  source public.company_source not null default 'cadastro',
  verified_by uuid references auth.users on delete set null,
  verified_institution_id uuid references public.institutions on delete set null,
  verified_at timestamptz,
  rejection_reason text,
  -- Consentimento LGPD para exibir dados e compartilhar contatos.
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Documento único por país, ignorando empresas sem documento.
create unique index companies_tax_id_uq on public.companies (country, tax_id_norm)
  where tax_id_norm is not null;
create index companies_status_idx on public.companies (status);
create index companies_sector_idx on public.companies (sector_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies on delete cascade,
  kind public.product_kind not null,
  name text not null,
  description text,
  hs_code text check (hs_code is null or hs_code ~ '^[0-9]{2,10}$'),
  sector_id text references public.sectors on delete set null,
  volume text,
  unit text,
  frequency text,
  created_at timestamptz not null default now()
);
create index products_company_idx on public.products (company_id);
create index products_kind_sector_idx on public.products (kind, sector_id);

create table public.interests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies on delete cascade,
  kind public.interest_kind not null,
  description text,
  ticket_range text,
  created_at timestamptz not null default now()
);
create index interests_company_idx on public.interests (company_id);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies on delete cascade,
  name text not null,
  position text,
  email text,
  phone text,
  whatsapp text,
  languages text[] not null default '{}',
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index contacts_company_idx on public.contacts (company_id);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  kind public.interest_kind,
  sector_id text references public.sectors on delete set null,
  target_country public.country_code,
  institution_id uuid references public.institutions on delete set null,
  created_by uuid references auth.users on delete set null default auth.uid(),
  expires_at date,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  from_company uuid not null references public.companies on delete cascade,
  to_company uuid not null references public.companies on delete cascade,
  message text check (message is null or length(message) <= 2000),
  status public.connection_status not null default 'enviado',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint connection_not_self check (from_company <> to_company),
  constraint connection_unique unique (from_company, to_company)
);
create index connection_to_idx on public.connection_requests (to_company);

create table public.zpe_benefits (
  id uuid primary key default gen_random_uuid(),
  title_pt text not null,
  title_en text not null,
  body_pt text not null,
  body_en text not null,
  icon text,
  sort_order int not null default 0
);

-- Textos da home e da página da missão editáveis pelo admin.
-- Quando uma chave existe aqui, ela substitui o texto padrão do i18n.
create table public.site_texts (
  key text primary key,
  value_pt text not null,
  value_en text not null,
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id uuid,
  payload jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);
