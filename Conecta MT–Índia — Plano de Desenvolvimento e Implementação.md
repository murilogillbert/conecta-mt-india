# Conecta MT–Índia — Plano de Desenvolvimento e Implementação

Dec 7, 2026 · @Gillbert

## Visão geral

O Conecta MT–Índia é uma plataforma pública e gratuita que reúne empresas brasileiras e indianas, seus produtos, demandas e interesses de investimento. Ela também divulga a ZPE de Cáceres como porta de entrada para indústrias indianas no Brasil. A meta é chegar à missão Mato Grosso–Índia, prevista para o próximo trimestre, com as conversas entre empresas já iniciadas e as reuniões planejadas.

**Objetivos**

- Deixar claro, para todos os envolvidos, quem vende, quem compra e quem quer investir.
- Agilizar a prospecção antes da missão por meio de contatos cadastrados e pedidos de conexão.
- Dar à gestão (FIEMT, ZPE Cáceres, Câmara de Comércio de MT e, se oportuno, CCIB) uma base validada para planejar as negociações.
- Promover os benefícios de instalação na ZPE de Cáceres.

**Público**

| Perfil | O que busca |
| --- | --- |
| Empresa brasileira (MT e demais estados) | Compradores, investidores e parceiros indianos |
| Empresa indiana | Fornecedores de insumos locais, parceiros e instalação na ZPE |
| Gestão institucional | Validar empresas, mapear oportunidades e preparar a agenda da missão |
| Visitante | Conhecer a iniciativa e se inscrever na missão |

**Escopo do MVP**

- Home pública com empresas, produtos (oferta e demanda), interesses de investimento e benefícios da ZPE.
- Cadastro livre de empresas, com verificação feita pela gestão.
- Área privada da empresa: perfil, produtos, interesses, contatos e as oportunidades e parceiros sugeridos.
- Painel de gestão para validar empresas, cadastrar empresas mapeadas e publicar oportunidades.
- Painel administrativo para usuários, papéis e conteúdo.
- Links para o formulário da missão da Câmara de Comércio e para o site da ZPE.
- Interface em português e inglês.

**Fora do escopo do MVP**

- Chat interno em tempo real. O contato acontece por e-mail ou WhatsApp cadastrados.
- Pagamentos, contratos e assinatura digital.
- Tradução automática do conteúdo cadastrado pelas empresas.
- Integração automática com Receita Federal ou MCA India. A verificação no MVP é manual.

## Arquitetura e stack

A plataforma usa três peças gratuitas: React no navegador, Cloudflare Pages com Pages Functions e Supabase para banco, login e arquivos. Fica publicada no domínio público da Cloudflare (`conecta-mt-india.pages.dev`). Não há servidor próprio nem domínio para manter, e o custo operacional é zero dentro dos limites dos planos gratuitos (ver Riscos).

&#91;embedded content: arquitetura · navegador, Cloudflare Pages e Supabase\]

O navegador lê e grava direto no Supabase com a chave pública (anon key), e o RLS decide o que cada papel pode ver. As Pages Functions (pasta `functions/api`, servidas em `/api`) existem só para o que exige a chave de serviço: convidar usuários da gestão, alterar papéis, consultar CNPJ e exportar CSV. Elas rodam no runtime de Workers da Cloudflare em TypeScript/JavaScript, com a flag `nodejs_compat` para APIs do Node. O formulário da missão e o site da ZPE são links externos.

| Decisão | Escolha | Por quê |
| --- | --- | --- |
| Front-end | React + Vite + TypeScript | Leve, rápido, build estático servido pela CDN da Cloudflare |
| Back-end | Pages Functions em `functions/api` | Mesmo repositório, sem servidor para manter, plano gratuito |
| Hospedagem e domínio | Cloudflare Pages em `conecta-mt-india.pages.dev` | Banda ilimitada no plano gratuito, uso comercial permitido, sem depender da TI das instituições |
| Banco e autenticação | Supabase (Postgres, Auth, Storage) | Plano gratuito, RLS nativo, região São Paulo |
| Segurança de dados | Row Level Security | A regra vale mesmo se alguém chamar a API direto |
| Proteção do cadastro | Cloudflare Turnstile | Captcha gratuito, da mesma plataforma, aceito pelo Supabase Auth |

## Papéis e permissões

São três papéis: **Admin**, **Gestão** e **Empresa**. Quem se cadastra recebe o papel Empresa. Só o Admin concede o papel Gestão, sempre vinculado a uma instituição.

| Papel | Quem | Principais permissões |
| --- | --- | --- |
| Admin | Equipe técnica (você) | Tudo: usuários, papéis, instituições, conteúdo da ZPE, configurações e auditoria |
| Gestão | FIEMT, ZPE Cáceres, Câmara de Comércio de MT e CCIB (se aderir) | Verificar ou rejeitar empresas, cadastrar empresas mapeadas, publicar oportunidades, ver todos os contatos, exportar dados |
| Empresa | Empresas brasileiras e indianas cadastradas | Editar o próprio perfil, produtos, interesses e contatos; ver oportunidades e sugestões; pedir conexão a outras empresas |
| Visitante (sem login) | Público | Ver a home, empresas verificadas, produtos, interesses e benefícios da ZPE; acessar os links da missão |

**Matriz de permissões**

| Ação | Visitante | Empresa | Gestão | Admin |
| --- | --- | --- | --- | --- |
| Ver empresas verificadas, produtos e interesses | Sim | Sim | Sim | Sim |
| Ver contatos das empresas | Não | Só se a empresa dela estiver verificada **e** houver conexão aceita com a outra empresa | Sim | Sim |
| Editar dados de empresas | — | Só a própria | Sim, inclusive mapeadas (registrado no `audit_log`) | Sim |
| Alterar o status de verificação | Não | Não | Sim | Sim |
| Cadastrar empresa mapeada (sem dono) | Não | Não | Sim | Sim |
| Publicar oportunidades | Não | Não | Sim | Sim |
| Editar os benefícios da ZPE e os textos da home | Não | Não | Não | Sim |
| Conceder papéis | Não | Não | Não | Sim |

**Fluxo de verificação**

1. A empresa cria a conta, confirma o e-mail e preenche o perfil (CNPJ ou registro indiano, setor, site, contato).
2. O perfil entra como `pendente` e aparece só para a própria empresa e para a gestão.
3. A gestão confere os dados (CNPJ na Receita, site, contato direto) e muda o status para `verificada` ou `rejeitada`, com motivo.
4. Quando verificada, a empresa aparece na home e pode pedir conexões a outras empresas verificadas. Os contatos de cada empresa ficam visíveis para a outra quando o pedido é aceito.
5. Se a própria empresa alterar o CNPJ, a razão social ou o país, o status volta para `pendente`, o que é feito por uma trigger no banco. Correções feitas pela gestão não mudam o status.
6. Empresas mapeadas pela gestão (sem dono) não aceitam conexões, então seus contatos só aparecem para a gestão. Quando a empresa real cria a conta, a gestão transfere o perfil para ela; um novo cadastro com o mesmo documento é bloqueado.

Cada verificação registra quem verificou, de qual instituição e quando. Assim cada instituição responde pelas empresas que validou.

## Modelo de dados

O banco é PostgreSQL no Supabase. A segurança fica no próprio banco, via Row Level Security (RLS), e por isso o front-end pode consultar as tabelas direto, sem uma API intermediária para leitura.

| Tabela | Finalidade | Campos principais |
| --- | --- | --- |
| `institutions` | Instituições da gestão | `id`, `name`, `acronym` (FIEMT, ZPE, CCMT, CCIB), `logo_url` |
| `profiles` | Extensão de `auth.users` | `id` (= auth.uid), `full_name`, `role` (admin, gestao, empresa), `institution_id`, `locale` |
| `companies` | Empresas brasileiras e indianas | `id`, `owner_id` (nulo se mapeada), `name`, `trade_name`, `country` (BR, IN), `state`, `city`, `tax_id` (CNPJ/GSTIN/CIN), `sector_id`, `size`, `description`, `website`, `logo_url`, `wants_zpe`, `status` (pendente, verificada, rejeitada), `source` (cadastro, mapeada), `verified_by`, `verified_at`, `rejection_reason` |
| `sectors` | Setores padronizados | `id`, `name_pt`, `name_en` (agro, mineração, alimentos, farma, têxtil, energia, TI, logística…) |
| `products` | Ofertas e demandas | `id`, `company_id`, `kind` (oferta, demanda), `name`, `description`, `hs_code` (NCM/HS), `sector_id`, `volume`, `unit`, `frequency` |
| `interests` | Interesses de negócio | `id`, `company_id`, `kind` (investimento, joint\_venture, importacao, exportacao, instalacao\_zpe, tecnologia, distribuicao), `description`, `ticket_range` |
| `contacts` | Pessoas de contato | `id`, `company_id`, `name`, `position`, `email`, `phone`, `whatsapp`, `languages`, `is_primary` |
| `opportunities` | Oportunidades publicadas pela gestão | `id`, `title`, `description`, `kind`, `sector_id`, `target_country`, `institution_id`, `created_by`, `expires_at`, `is_published` |
| `connection_requests` | Pedidos de contato entre empresas | `id`, `from_company`, `to_company`, `message`, `status` (enviado, aceito, recusado), `created_at` |
| `zpe_benefits` | Conteúdo da seção ZPE | `id`, `title_pt`, `title_en`, `body_pt`, `body_en`, `icon`, `sort_order` |
| `audit_log` | Histórico de ações sensíveis | `id`, `actor_id`, `action`, `entity`, `entity_id`, `payload`, `created_at` |

**Regras de RLS**

- `companies`, `products`, `interests`: leitura pública quando `status = 'verificada'`. O dono e a gestão leem tudo. Só o dono e a gestão escrevem; a gestão também cadastra empresas mapeadas (sem dono).
- `contacts`: leitura apenas para o dono, para a gestão e para empresas verificadas com conexão aceita com a empresa dona do contato. Nunca é pública.
- `owner_id` e `source` só mudam pela gestão (transferência de empresa mapeada). Documento único por país (`country`, documento normalizado).
- `status`, `verified_by` e `verified_at` só mudam pela gestão ou pelo admin. Uma trigger bloqueia a alteração feita por outro papel.
- `profiles.role` e `institution_id` só mudam pelo admin.
- `opportunities`: leitura pública quando publicadas; escrita pela gestão.
- `connection_requests`: leitura e escrita pelas duas empresas envolvidas e pela gestão.

**Esqueleto SQL (migration inicial)**

```sql
create type user_role as enum ('admin','gestao','empresa');
create type company_status as enum ('pendente','verificada','rejeitada');
create type product_kind as enum ('oferta','demanda');

create table institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  acronym text unique not null
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  role user_role not null default 'empresa',
  institution_id uuid references institutions,
  locale text default 'pt'
);

-- papel do usuário atual, usado nas policies
-- (não usar o nome current_role: é palavra reservada do Postgres)
create function public.auth_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create function public.is_staff() returns boolean
language sql stable as $$ select public.auth_role() in ('admin','gestao') $$;

-- cria o profile no signup
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- companies: crie a tabela conforme o quadro acima, depois:
alter table companies enable row level security;
create policy "public read verified" on companies for select
  using (status = 'verificada' or owner_id = auth.uid() or public.is_staff());
create policy "owner insert" on companies for insert
  with check (owner_id = auth.uid() and status = 'pendente');
create policy "staff insert" on companies for insert
  with check (public.is_staff());
create policy "owner or staff update" on companies for update
  using (owner_id = auth.uid() or public.is_staff())
  with check (owner_id = auth.uid() or public.is_staff());
```

A versão completa e testada está em `supabase/migrations` (0001 a 0004): inclui a trigger `companies_guard` (campos protegidos e volta para `pendente`), a função `can_see_contacts` (contatos só após conexão aceita), a auditoria e as funções RPC.

**Matching de parceiros**

A função `suggest_partners(company_id)` devolve empresas verificadas do outro país que têm produto de tipo oposto no mesmo setor ou no mesmo código HS (minha demanda contra a oferta delas, e o inverso). Ela dá mais peso a quem tem interesse compatível, como investimento com investimento ou ZPE com fornecedor local. Para **insumos locais**, a mesma função filtra empresas de MT com oferta no setor da demanda da empresa indiana. A lógica fica em SQL (RPC), sem custo extra de servidor.

## Páginas e funcionalidades

O site tem quatro áreas: pública, empresa, gestão e admin. Cada área tem seu próprio layout e uma rota protegida pelo papel do usuário.

| Rota | Área | Conteúdo |
| --- | --- | --- |
| `/` | Pública | Home completa (detalhada abaixo) |
| `/empresas` | Pública | Diretório com busca e filtros: país, setor, estado, interesse, “quer instalar na ZPE” |
| `/empresas/:id` | Pública | Perfil da empresa: descrição, produtos, interesses. Botão “Conectar”, que pede login |
| `/produtos` | Pública | Vitrine de ofertas e demandas, com filtros por tipo, setor e código HS |
| `/zpe-caceres` | Pública | Benefícios, localização e logística, passo a passo para se instalar, link para o site da ZPE |
| `/missao` | Pública | Sobre a missão MT–Índia, datas e link para o formulário da Câmara de Comércio |
| `/entrar`, `/cadastro` | Pública | Login e cadastro (e-mail e senha ou link mágico) |
| `/painel` | Empresa | Resumo: status de verificação, completude do perfil, sugestões e pedidos de conexão |
| `/painel/perfil` | Empresa | Dados da empresa e logo |
| `/painel/produtos` | Empresa | CRUD de ofertas e demandas |
| `/painel/interesses` | Empresa | CRUD de interesses de investimento e parceria |
| `/painel/contatos` | Empresa | Pessoas de contato e idiomas |
| `/painel/oportunidades` | Empresa | Oportunidades da gestão, parceiros sugeridos e fornecedores locais |
| `/painel/conexoes` | Empresa | Pedidos enviados e recebidos; os contatos são liberados quando o pedido é aceito |
| `/gestao` | Gestão | Fila de verificação, indicadores e exportação em CSV |
| `/gestao/empresas` | Gestão | Todas as empresas, cadastro de empresas mapeadas, verificar e rejeitar |
| `/gestao/oportunidades` | Gestão | Publicar e editar oportunidades |
| `/gestao/conexoes` | Gestão | Acompanhar as conexões para montar a agenda da missão |
| `/admin` | Admin | Usuários, papéis, instituições, setores, benefícios da ZPE e log de auditoria |

**Home, em ordem de rolagem**

1. **Barra de país e idioma** (fixa no topo, em todas as páginas): dois botões com bandeira, “Brasil · Português” e “India · English”. Ao clicar, todos os textos da interface mudam na hora, sem recarregar a página (detalhes em Identidade visual e UX).
2. **Hero**: título, chamada “Conectando Mato Grosso e Índia” e dois botões, “Cadastrar minha empresa” e “Inscrever-se na missão”.
3. **Números**: empresas verificadas (BR e IN), produtos em oferta, demandas e interesses de investimento. Os valores vêm de uma view com contagens.
4. **Empresas em destaque**: cards com bandeira, setor e selo “Verificada”, e link para o diretório.
5. **O que está sendo vendido e comprado**: duas colunas, ofertas e demandas, com as entradas mais recentes.
6. **Interesses de investimento**: cards por tipo (investimento, joint venture, ZPE, tecnologia).
7. **Por que instalar na ZPE de Cáceres**: benefícios vindos da tabela `zpe_benefits` e link para o site da ZPE.
8. **Quem valida**: logos de FIEMT, ZPE Cáceres, Câmara de Comércio de MT e CCIB.
9. **Chamada final**: botão para o [formulário da missão MT–Índia](https://forms.cloud.microsoft/pages/responsepage.aspx?id=JPDkgv2oEkeXN09sQGivVavYsFLkxwFKkzH4TJvubK5UNTc2U0pKNUhFRE9UMUdNU0wyM1QwOElKMy4u&route=shorturl) e link para o [site da ZPE Cáceres](https://zpematogrosso.com.br/).
10. **Rodapé**: instituições, política de privacidade e termos de uso.

**Conteúdo inicial dos benefícios da ZPE**

O texto abaixo segue a Lei 11.508/2007, alterada pela Lei 14.184/2021, e a apresentação do MDIC. Ele precisa ser validado pela ZPE antes de ir ao ar, porque a reforma tributária (LC 214/2025) troca PIS/Cofins por CBS.

- Máquinas e equipamentos (CAPEX): importação ou compra no mercado interno com suspensão de II, AFRMM, IPI, PIS e Cofins. II e AFRMM viram isenção após 5 anos; IPI, PIS e Cofins viram alíquota zero após 2 anos.
- Matérias-primas, intermediários e embalagens (OPEX): suspensão dos mesmos tributos federais.
- Despacho aduaneiro feito dentro da própria ZPE.
- Atendimento a empresas de serviços ligados à industrialização ou destinados ao exterior, incluídas pela Lei 14.184/2021.
- Localização estratégica no oeste de MT, perto da fronteira com a Bolívia e da produção de grãos e minérios.

## Identidade visual e UX

A paleta junta as cores de Mato Grosso e do Brasil (verde, amarelo, azul) com as da Índia (laranja açafrão, verde, azul do chakra). O verde e o azul são comuns aos dois países e funcionam como cores-base. Amarelo e laranja servem de destaque e representam a ponte entre MT e Índia.

| Token | Uso | Hex sugerido |
| --- | --- | --- |
| `--brand-green` | Cor principal, botões primários, selo “Verificada” | `#0B8F4D` |
| `--brand-blue` | Cabeçalho, links, fundo do hero | `#0A3D91` |
| `--brand-yellow` | Destaques do lado Brasil/MT, badges | `#F5C400` |
| `--brand-orange` | Destaques do lado Índia, chamada para a missão | `#FF8C1A` |
| `--ink` | Texto | `#0F172A` |
| `--surface` | Fundo dos cards | `#FFFFFF` / `#F8FAFC` |

**Diretrizes**

- Hero com um gradiente sutil de verde para azul e uma linha curva em amarelo e laranja ligando os dois países, como um arco de rota. Fazer em SVG leve, sem imagens pesadas.
- Bandeirinhas BR e IN nos cards, para identificar o país de relance.
- Amarelo e laranja só como destaque, nunca em textos longos. Conferir o contraste de texto com o padrão WCAG AA.
- Tipografia: Inter ou Plus Jakarta Sans (Google Fonts, com `display=swap`).
- Componentes: Tailwind CSS e shadcn/ui (Radix), que são leves e acessíveis. Ícones do Lucide.
- Mobile first: boa parte dos empresários vai abrir o link pelo WhatsApp.
- Animações curtas (150 a 250 ms) em hover e entrada de cards, respeitando `prefers-reduced-motion`.

**Idiomas**

- **Seletor Brasil/Índia no topo**: uma barra fina e fixa acima do cabeçalho, com dois botões lado a lado, cada um com bandeira e nome: “Brasil · Português” e “India · English”. O botão ativo fica destacado (verde para Brasil, laranja para Índia). No celular, a barra mostra só as bandeiras e as siglas PT e EN.
- **Troca instantânea**: o clique chama `i18n.changeLanguage()` do `react-i18next` e todos os textos mudam sem recarregar, inclusive títulos e rótulos que vêm do banco (colunas `_pt` e `_en`). O atributo `<html lang>` acompanha a troca.
- **Bandeiras em SVG**, não em emoji: o Windows não exibe emojis de bandeira. Usar arquivos leves em `src/assets/flags/br.svg` e `in.svg`.
- **Escolha lembrada**: fica no `localStorage` e, para usuários logados, em `profiles.locale`. Links compartilhados podem levar `?lang=pt` ou `?lang=en`.
- **Primeira visita**: o idioma vem do navegador (`navigator.language`). Português abre em Brasil; qualquer outro idioma abre em Índia/English.
- **Acessibilidade**: os dois botões formam um grupo com `aria-pressed`, navegação por teclado e o nome do idioma escrito, sem depender só da bandeira.
- **Conteúdo das empresas**: aparece no idioma em que foi escrito. O formulário recomenda descrição também em inglês, a língua de negócios com a Índia.
- **Textos institucionais** (benefícios da ZPE e setores) têm colunas `_pt` e `_en` no banco.

## Estrutura do repositório

É um repositório único: o front fica na raiz e as Pages Functions em `/api`, e o Cloudflare Pages publica os dois juntos a cada push.

```
conecta-mt-india/
├─ functions/               # Cloudflare Pages Functions (servidas em /api)
│  └─ api/
│     ├─ admin/invite.ts     # convida usuário da gestão (service role)
│     ├─ admin/set-role.ts   # altera papel e instituição
│     ├─ cnpj/[cnpj].ts      # consulta CNPJ (BrasilAPI) para a gestão
│     └─ export/companies.ts # CSV para a gestão
├─ supabase/
│  ├─ migrations/            # 0001_schema.sql, 0002_rls.sql, 0003_functions.sql
│  └─ seed.sql               # instituições, setores, benefícios ZPE, empresas demo
├─ public/
│  └─ _headers               # cabeçalhos de segurança e cache (sem _redirects: o Pages já serve o SPA)
├─ src/
│  ├─ app/                   # router, providers, layouts por área
│  ├─ assets/flags/          # br.svg, in.svg
│  ├─ components/ui/         # shadcn/ui
│  ├─ components/            # CountrySwitcher, CompanyCard, ProductList, StatusBadge…
│  ├─ features/
│  │  ├─ auth/               # login, cadastro, RequireRole
│  │  ├─ companies/          # diretório, perfil, formulários
│  │  ├─ products/
│  │  ├─ interests/
│  │  ├─ contacts/
│  │  ├─ opportunities/
│  │  ├─ connections/
│  │  ├─ zpe/
│  │  ├─ gestao/
│  │  └─ admin/
│  ├─ lib/supabase.ts        # client com anon key
│  ├─ lib/database.types.ts  # gerado pelo Supabase CLI
│  ├─ i18n/pt.json, en.json
│  └─ styles/index.css       # tokens de cor + Tailwind
├─ .env.example
├─ .dev.vars.example         # segredos das Functions em desenvolvimento
├─ wrangler.toml             # nome do projeto, nodejs_compat
└─ README.md
```

**Bibliotecas**

| Camada | Escolha | Motivo |
| --- | --- | --- |
| Build | Vite + React + TypeScript | Build rápido, saída estática para o Cloudflare Pages |
| Rotas | React Router | Layouts aninhados e rotas protegidas |
| Dados | `@supabase/supabase-js` + TanStack Query | Cache, loading e refetch sem código repetido |
| Formulários | React Hook Form + Zod | Validação tipada, CNPJ e e-mail |
| UI | Tailwind CSS + shadcn/ui + Lucide | Leve, moderno, fácil de manter |
| i18n | react-i18next | Troca PT/EN instantânea pelo seletor Brasil/Índia |
| API | Cloudflare Pages Functions + Wrangler | Só para o que precisa da service role; `wrangler pages dev` roda tudo localmente |
| Qualidade | ESLint, Prettier, Vitest | Padrão mínimo |

**Convenções**

- Branches: `main` (produção), `develop` (preview) e `feat/<nome>`. Cada branch enviada ao GitHub ganha um preview automático no Cloudflare Pages (`<branch>.conecta-mt-india.pages.dev`).
- Commits no padrão Conventional Commits (`feat:`, `fix:`, `chore:`).
- Toda mudança de banco vira migration em `supabase/migrations`. Nada de alterações manuais pelo painel em produção.
- Regenerar os tipos com `supabase gen types typescript` após cada migration.
- A `SUPABASE_SERVICE_ROLE_KEY` só existe como segredo das Functions (painel do Cloudflare ou `.dev.vars` local). Nunca usar o prefixo `VITE_` nela.
- Nenhum texto de interface fixo no código: tudo passa por `t('chave')` com entradas em `pt.json` e `en.json`.

## Plano de desenvolvimento

O MVP fica pronto em 6 semanas com um desenvolvedor, em sprints de uma semana (a Sprint 1 tem duas). A missão está prevista para o próximo trimestre, então sobra tempo para cadastros e conversas prévias antes dela. Se a data da missão for antecipada, as Sprints 2 e 3 podem rodar em paralelo, cortando para 5 semanas.

&#91;embedded content: roadmap do MVP · 5 sprints, 2 marcos\]

| Sprint | Entregas | Critério de aceite |
| --- | --- | --- |
| 0 · Fundação | Repositório no GitHub, Vite + Tailwind + shadcn, Supabase com migrations 0001 a 0003 e seed, Cloudflare Pages com preview por branch, layout base e tokens de cor | Push em `develop` gera preview; login e cadastro funcionando; RLS ativo em todas as tabelas |
| 1 · Área pública | Home completa, diretório com filtros, perfil público, vitrine de produtos, página da ZPE, página da missão com links, seletor Brasil/Índia com i18n PT/EN | Visitante navega tudo no celular sem login; o seletor troca todos os textos sem recarregar; empresas pendentes não aparecem; Lighthouse acima de 90 |
| 2 · Área da empresa | Painel, formulários de perfil, produtos, interesses e contatos, upload de logo, pedidos de conexão, oportunidades e parceiros sugeridos (RPC) | Uma empresa se cadastra e completa o perfil em menos de 10 minutos; contatos só aparecem após conexão aceita entre empresas verificadas |
| 3 · Gestão e admin | Fila de verificação, cadastro de empresa mapeada, oportunidades, exportação CSV, convite de usuários, papéis, edição dos benefícios da ZPE, audit log | Gestão verifica uma empresa em menos de 1 minuto; empresa não consegue alterar o próprio status nem pela API |
| 4 · Go-live | Testes de acesso por papel, política de privacidade e termos, publicação em pages.dev, SMTP, keep-alive, treinamento da gestão, carga das empresas mapeadas | Checklist de go-live da próxima seção 100% marcado |

## Implementação e deploy

O deploy é automático a cada push no GitHub. O Cloudflare Pages publica o front e as Functions em `https://conecta-mt-india.pages.dev`, e o Supabase guarda banco, autenticação e arquivos. Não é preciso domínio próprio nem a TI das instituições.

**1. Supabase**

1. Criar o projeto na região South America (São Paulo).
2. Rodar `supabase link` e `supabase db push` para aplicar as migrations, e depois o `seed.sql`.
3. Em Auth: ativar a confirmação de e-mail, definir o Site URL como `https://conecta-mt-india.pages.dev` e incluir `https://*.conecta-mt-india.pages.dev/**` na lista de redirect, para os previews.
4. Em Auth, Bot protection: ativar o Cloudflare Turnstile com a chave secreta gerada no painel da Cloudflare.
5. Em Storage: criar o bucket público `logos`, com policy de upload só na pasta `company_id` do dono.
6. Configurar um SMTP próprio (por exemplo, Resend ou o e-mail da instituição). O SMTP padrão do Supabase tem limite baixo de envios por hora.
7. Criar o primeiro admin: cadastrar pelo site e promover via SQL (`update profiles set role = 'admin' where id = '…'`).

**2. Cloudflare Pages**

1. No painel da Cloudflare: Workers & Pages, Create, Pages, Connect to Git. Escolher o repositório do GitHub.
2. Nome do projeto: `conecta-mt-india`. O nome define o endereço público; se estiver ocupado, a Cloudflare acrescenta um sufixo, então confira antes de divulgar o link.
3. Build: preset Vite (ou React), comando `npm run build`, saída `dist`, branch de produção `main`.
4. Em Settings, Runtime: ativar a compatibility flag `nodejs_compat` (ou declarar no `wrangler.toml`).
5. Não criar `public/_redirects`: a regra `/* /index.html 200` costuma ser rejeitada como loop. Sem `404.html` no build, o Cloudflare Pages já serve o `index.html` nas rotas do React, e as rotas `/api/*` continuam indo para as Functions.
6. Cadastrar as variáveis em Settings, Variables and Secrets, com os mesmos valores em Production e Preview (banco único):

| Variável | Onde é usada | Tipo |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Front (build) | Texto |
| `VITE_SUPABASE_ANON_KEY` | Front (build) | Texto (protegida pelo RLS) |
| `VITE_TURNSTILE_SITE_KEY` | Front (build) | Texto |
| `VITE_MISSION_FORM_URL` | Front (botão da missão) | Texto |
| `VITE_ZPE_SITE_URL` | Front | Texto |
| `SUPABASE_URL` | Functions (`context.env`) | Texto |
| `SUPABASE_SERVICE_ROLE_KEY` | Functions (`context.env`) | **Secret (criptografado)** |

**3. Desenvolvimento local**

1. `npm run dev` sobe só o front (Vite) para trabalhar na interface.
2. Para testar as Functions junto: `npm run build` e `npx wrangler pages dev dist`, com os segredos em `.dev.vars` (fora do Git).
3. Supabase local opcional: `supabase start` roda banco e Auth em Docker para testar migrations antes do `db push`.

**4. Domínio**

O site fica em `conecta-mt-india.pages.dev`, com SSL automático. Se depois alguma instituição quiser um endereço próprio, basta adicionar um Custom Domain no projeto e criar um CNAME; o endereço `pages.dev` continua funcionando.

**Checklist de go-live**

- [ ] RLS ativado em todas as tabelas (`select tablename from pg_tables where schemaname = 'public' and rowsecurity = false` não retorna nada)
- [ ] Testes de acesso com um usuário de cada papel: visitante não vê contatos, empresa pendente não aparece na home, empresa não muda o próprio status
- [ ] Service role ausente do bundle do front (buscar “service\_role” em `dist/`)
- [ ] Seletor Brasil/Índia trocando todos os textos, sem chave de tradução faltando em `pt.json` ou `en.json`
- [ ] Benefícios da ZPE validados pela ZPE Cáceres
- [ ] Política de privacidade e termos publicados nos dois idiomas
- [ ] Usuários da gestão convidados e treinados (uma sessão de 30 minutos)
- [ ] Seed de demonstração removido ou marcado como exemplo
- [ ] Keep-alive semanal rodando (GitHub Actions). Backup fica fora do MVP por decisão da gestão; reavaliar o plano Pro antes da missão
- [ ] Contas e empresas de teste apagadas (previews usam o mesmo banco de produção)
- [ ] Lighthouse com performance e acessibilidade acima de 90 no mobile

## Segurança, LGPD, riscos e próximos passos

**Segurança e LGPD**

- Os contatos de pessoas físicas (nome, e-mail, telefone) são dados pessoais. Ficam fora da área pública e só são visíveis para a gestão e para empresas verificadas com conexão aceita.
- No cadastro, a empresa dá consentimento explícito para exibir os dados e compartilhar contatos com outras empresas verificadas e com as instituições da gestão.
- Uma instituição precisa ser a controladora formal dos dados, por exemplo a FIEMT. Ela deve constar na política de privacidade com o canal do encarregado (DPO).
- A empresa pode excluir a própria conta e os dados a qualquer momento, pelo painel.
- Proteção contra cadastro automático: Cloudflare Turnstile ou hCaptcha no cadastro, ambos gratuitos e suportados pelo Supabase Auth.
- Alterações de status e de papel ficam no `audit_log`.

**Riscos e mitigação**

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Plano gratuito do Supabase pausa o projeto após cerca de 7 dias sem uso e limita o banco a 500 MB | Site fora do ar em períodos parados | Um cron semanal (GitHub Actions) consulta o banco; avaliar o plano Pro (US$ 25/mês) perto da missão |
| Limite gratuito das Pages Functions (100 mil requisições por dia) e de 500 builds por mês | Falhas nas ações da gestão em pico de uso | As Functions só atendem ações administrativas; a leitura vai direto ao Supabase. Volume esperado fica muito abaixo do limite |
| Endereço `pages.dev` passa menos credibilidade que um domínio institucional | Empresas desconfiarem do site | Logos e links das instituições na home, link para a plataforma nos sites da FIEMT e da ZPE; domínio próprio pode ser ligado depois sem mudar o código |
| Empresas falsas ou duplicadas | Perda de credibilidade | Verificação manual, consulta de CNPJ via `/api`, CNPJ único no banco e Turnstile no cadastro |
| Baixa adesão das empresas indianas | Plataforma vazia do lado da Índia | Seletor India/English no topo, divulgação via CCIB e cadastro de empresas mapeadas pela gestão |
| Benefícios fiscais mudarem com a reforma tributária | Informação errada na home | Conteúdo editável pelo admin e validado pela ZPE |
| Dependência de um único desenvolvedor | Manutenção travada | README, migrations versionadas e este documento no repositório |

**Próximos passos**

- [ ] Apresentar este plano aos gestores e definir a instituição controladora dos dados
- [ ] Confirmar a data da missão para fixar a data do go-live
- [ ] Criar a conta Cloudflare e reservar o projeto `conecta-mt-india` (garante o endereço `pages.dev`)
- [ ] Pedir à ZPE Cáceres o texto oficial dos benefícios e os logos institucionais
- [ ] Criar o repositório e iniciar a Sprint 0

**Evoluções depois do MVP**

- Agenda de reuniões da missão (slots por empresa) gerada a partir das conexões aceitas.
- Notificações por e-mail ou WhatsApp quando chega um pedido de conexão.
- Painel com indicadores para os gestores (setores mais buscados, volume de demandas por país).
- Visualização em grafo das relações entre empresas, setores e produtos.
- Tradução assistida por IA das descrições das empresas.
