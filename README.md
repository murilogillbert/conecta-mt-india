# Conecta MT–Índia

Plataforma pública e gratuita que reúne empresas brasileiras e indianas, seus produtos, demandas e interesses de investimento, e divulga a ZPE de Cáceres.

- Planejamento: [Plano de Desenvolvimento e Implementação](./Conecta%20MT–Índia%20—%20Plano%20de%20Desenvolvimento%20e%20Implementação.md) e [Plano de Implantação](./Plano%20de%20Implantação.md).
- Stack: React + Vite + TypeScript, Tailwind CSS, Cloudflare Pages (com Pages Functions em `/api`) e Supabase (Postgres, Auth, Storage).

## Estrutura

```
functions/            Pages Functions (servidas em /api), usam a service role
  _lib/supabase.ts    validação do JWT, papel do usuário, auditoria
  api/admin/          invite.ts, set-role.ts
  api/cnpj/[cnpj].ts  consulta BrasilAPI (gestão)
  api/export/         companies.ts (CSV)
  api/account/        delete.ts (exclusão de conta, LGPD)
supabase/
  migrations/         0001_schema, 0002_rls, 0003_functions, 0004_storage
  seed.sql            instituições, setores, benefícios da ZPE
  seed_demo.sql       empresas [DEMO] (só para apresentação)
src/
  app/                router e layouts
  features/           home, companies, products, zpe, mission, auth, panel, gestao, admin, legal
  components/         UI (padrão shadcn/ui), CountrySwitcher, Flag, StatusBadge
  i18n/               pt.json, en.json
  lib/                supabase client, tipos do banco, queries, validadores
```

## Regras de acesso (resumo)

As regras ficam no banco (RLS e triggers), então valem mesmo se alguém chamar a API direto.

- Visitante vê empresas **verificadas**, produtos, interesses, oportunidades publicadas e benefícios da ZPE. Nunca vê contatos.
- Empresa edita só a própria empresa. Não altera status, dono, origem nem dados de verificação. Se mudar razão social, país ou documento, volta para `pendente`.
- **Contatos** aparecem para o dono, para a gestão e para empresas **verificadas** com **conexão aceita** com a empresa.
- Só empresa verificada pede conexão, e só para empresa verificada. Quem recebe aceita ou recusa; a resposta é final.
- Gestão verifica/rejeita (com motivo), cadastra e edita empresas (inclusive mapeadas), publica oportunidades e exporta CSV. Toda edição da gestão vai para o `audit_log`.
- Empresa mapeada (sem dono) não aceita conexões; seus contatos só aparecem para a gestão. A gestão transfere o perfil para a conta da empresa real.
- Admin gerencia usuários, papéis, instituições, setores, benefícios da ZPE e textos do site.

## Desenvolvimento local

Pré-requisitos: Node 22+, Docker (opcional, para o Supabase local).

```powershell
npm install
copy .env.example .env.local      # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev                       # só o front, em http://localhost:5173
```

Para testar as Functions junto:

```powershell
copy .dev.vars.example .dev.vars  # SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY
npm run build
npm run pages:dev                 # front + /api em http://localhost:8788
```

Supabase local (opcional):

```powershell
npx supabase start                # sobe Postgres, Auth e Storage em Docker e aplica migrations + seed
npx supabase status               # mostra URL e chaves locais
```

Comandos de qualidade: `npm run lint`, `npm run typecheck`, `npm run i18n:check`, `npm run build`.

### Dados simulados

Com o Supabase local rodando:

```powershell
npm run sim:seed                       # 60 empresas (60% BR, 40% IN)
npm run sim:seed -- --empresas=120     # outra quantidade
npm run sim:seed -- --semente=7        # outro sorteio (mesma semente = mesmos dados)
npm run sim:clean                      # remove só o que o script criou
```

O script cria admin, um usuário de gestão por instituição, empresas com dono e mapeadas (verificadas, pendentes e rejeitadas), produtos com código HS, interesses, contatos, conexões (aceitas, pendentes e recusadas), oportunidades e registros de auditoria. Rodar de novo apaga a simulação anterior antes de criar outra.

- Todas as contas usam a senha `Simula@2026`: `admin@conecta.test`, `gestao.fiemt@conecta.test` (também `.zpe`, `.ccmt`, `.ccib`), `empresaNN.br@conecta.test` / `empresaNN.in@conecta.test` e `sem.empresa@conecta.test` (conta sem empresa, para testar a transferência). O script imprime a lista no final.
- Tudo fica marcado (e-mails `@conecta.test`, sites `*.example.com`), e é isso que o `sim:clean` apaga.
- Só roda contra `localhost`/`127.0.0.1`. Para outro endereço exige `--permitir-remoto`; como o projeto usa banco único, isso gravaria em produção.

### Interface e animações

Sem biblioteca de animação: tudo é CSS e dois componentes pequenos em `src/components/effects.tsx`.

- **Bolhas no fundo** (`BubbleBackground`): gradientes radiais animados só com `transform`. Não usam `filter: blur`, que pesa no celular.
- **Revelar ao rolar** (classe `reveal`): `animation-timeline: view()`, Baseline em todos os navegadores desde out/2026. Navegador sem suporte mostra o conteúdo sem animação.
- **Rota animada do hero**: traço desenhado com `stroke-dashoffset` e avião percorrendo o arco com `offset-path`.
- **Números que contam** (`CountUp`), faixa de setores rolando (`Marquee`), brilho nos botões (`shimmer`), entrada suave a cada troca de página e cartões que sobem no hover.
- Tudo para quando o sistema pede menos movimento (`prefers-reduced-motion`).

## Implantação

Resumo; o passo a passo completo está no [Plano de Implantação](./Plano%20de%20Implantação.md).

1. **Supabase** (projeto único, região São Paulo): `npx supabase link --project-ref <ref>`, `npx supabase db push`, depois rodar `supabase/seed.sql` no SQL Editor. Configurar Auth (Site URL, redirects, confirmação de e-mail, Turnstile, SMTP).
2. **Cloudflare Pages**: conectar o repositório, preset Vite, `npm run build`, saída `dist`, branch de produção `main`. Variáveis em Settings > Variables and Secrets (abaixo).
3. **GitHub**: secrets `SUPABASE_URL` e `SUPABASE_ANON_KEY` para o workflow de keep-alive.
4. Primeiro admin: cadastrar pelo site e promover no SQL Editor:
   `update profiles set role = 'admin' where email = '<email>';`
5. Regenerar os tipos: `npm run db:types`.

| Variável | Onde | Tipo |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Front (build) | Texto |
| `VITE_TURNSTILE_SITE_KEY` | Front (build) | Texto |
| `VITE_MISSION_FORM_URL`, `VITE_ZPE_SITE_URL` | Front (build) | Texto (têm valor padrão) |
| `SUPABASE_URL` | Functions | Texto |
| `SUPABASE_SERVICE_ROLE_KEY` | Functions | **Secret** |

Não há arquivo `_redirects`: o Cloudflare Pages já serve o `index.html` nas rotas do React quando não existe `404.html`, e as rotas `/api/*` vão para as Functions.

## Convenções

- Branches `main` (produção), `develop` e `feat/<nome>`; Conventional Commits.
- Toda mudança de banco vira migration em `supabase/migrations`. Depois do go-live o esquema fica congelado.
- Nenhum texto de interface fixo no código: tudo passa por `t('chave')` com entradas em `pt.json` e `en.json`.
- A `SUPABASE_SERVICE_ROLE_KEY` só existe como segredo das Functions. Nunca usar o prefixo `VITE_` nela.
