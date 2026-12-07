# Conecta MT–Índia — Plano de Implantação

07/12/2026 · Complementa o documento "Plano de Desenvolvimento e Implementação"

Este plano traz as decisões tomadas, o cronograma, o ambiente, o roteiro de implantação e o checklist de go-live. O código do MVP já está no repositório (ver README).

## 1. Decisões tomadas

| # | Tema | Decisão | Onde está no código |
| --- | --- | --- | --- |
| A1 | Diagrama de arquitetura | Stack é Cloudflare Pages + Supabase (a menção a Vercel foi corrigida no documento de desenvolvimento). | — |
| A2 | Liberação de contatos | Contatos só aparecem para o dono, para a gestão e para empresas **verificadas** com **conexão aceita**. | `can_see_contacts()` em `0002_rls.sql` |
| A3 | Gestão edita empresas | A gestão cadastra e edita empresas, inclusive as mapeadas. Toda edição da gestão vai para o `audit_log`. | policies de `companies` e `companies_audit()` |
| A4 | Empresas mapeadas | Policy `staff insert`; sem dono, a origem vira `mapeada`. | `0002_rls.sql`, `companies_guard()` |
| A5 | Troca de dono | Update com `with check`; a trigger impede que a empresa altere `owner_id`, `source`, status e dados de verificação. | `companies_guard()` |
| A6 | Volta para pendente | Só quando a própria empresa altera razão social, país ou documento. Correções da gestão não resetam o status. | `companies_guard()` |
| A7 | Documento único | Índice único em `(country, tax_id_norm)`, só letras e números, ignorando empresas sem documento. | `0001_schema.sql` |
| A8 | `_redirects` | Não existe. O Cloudflare Pages já serve o `index.html` nas rotas do SPA quando não há `404.html`. | `public/` sem `_redirects` |
| A9 | Ambientes | **Banco único.** Produção e previews usam o mesmo projeto Supabase. Depois do go-live o esquema do banco não muda mais. | — |
| A10 | Backup | **Não haverá backup** no momento. Fica só o keep-alive contra a pausa do plano gratuito. | `.github/workflows/keep-alive.yml` |

**Lacunas resolvidas no MVP**

| # | Item | Solução |
| --- | --- | --- |
| L1 | Exclusão de conta (LGPD) | `POST /api/account/delete`: remove logos e apaga a conta; o banco apaga em cascata empresa, produtos, interesses, contatos e conexões. |
| L2 | Empresa mapeada × empresa real | O cadastro com documento de empresa mapeada é bloqueado (`tax_id_mapped`). A gestão transfere o perfil pela tela da empresa (`transfer_company`). |
| L3 | Contatos de empresas mapeadas | Empresa sem dono não aceita conexões, então seus contatos só aparecem para a gestão. |
| L4 | Proteção das Functions | Todas validam o JWT do Supabase e o papel no `profiles` antes de usar a service role. |
| L5 | Números da home | Função `public_stats()` que só conta empresas verificadas. |
| L6 | Parceiros sugeridos | `suggest_partners()` é `security invoker` e filtra `status = 'verificada'`. |
| L7 | RLS de `profiles` e `audit_log` | `profiles`: cada um lê o próprio, staff lê todos; papel e instituição só mudam pelo admin. `audit_log`: só o admin lê. |
| L8 | Turnstile | Widget em cadastro, login, link mágico e recuperação de senha. |
| L9 | Aviso de pedido de conexão | Fora do MVP. Avaliar e-mail de notificação após o go-live. |
| L10 | Workers × Pages | Mantido Pages no MVP. |

**Consequências do banco único (A9)**

- Previews de branch gravam no banco de produção. Testes em preview devem usar contas e empresas de teste, apagadas antes do go-live.
- Toda migration é aplicada direto em produção. Por isso as migrations foram testadas antes em Postgres local; antes de qualquer `db push`, rodar `npx supabase start` e conferir localmente.
- Sem backup, uma exclusão errada não tem volta. A exclusão de empresas pela gestão pede confirmação e fica no `audit_log`, mas os dados apagados não são recuperáveis.

## 2. Decisões ainda pendentes

| Decisão | Quem decide | Prazo |
| --- | --- | --- |
| Data da missão MT–Índia | Câmara de Comércio de MT / FIEMT | 11/12/2026 |
| Instituição controladora dos dados e contato do DPO (texto final da política de privacidade) | FIEMT (jurídico) | 11/12/2026 |
| Adesão da CCIB (logo na home e papel Gestão) | CCIB | 08/01/2027 |
| Provedor de SMTP (Resend ou e-mail institucional) | Equipe técnica + TI FIEMT | 18/12/2026 |
| Texto oficial dos benefícios e do passo a passo de instalação na ZPE | ZPE Cáceres | 08/01/2027 |

## 3. Ambiente

| Ambiente | Front e Functions | Banco |
| --- | --- | --- |
| Local | `npm run dev` / `npm run pages:dev` | Supabase local (`npx supabase start`) ou o projeto de produção |
| Preview | Previews do Cloudflare Pages (`develop` e `feat/*`) | Projeto Supabase único |
| Produção | `main` em `conecta-mt-india.pages.dev` | Projeto Supabase único (São Paulo) |

As variáveis são as mesmas em Production e Preview:

| Variável | Uso | Tipo |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Front (build) | Texto |
| `VITE_TURNSTILE_SITE_KEY` | Front (build) | Texto |
| `VITE_MISSION_FORM_URL`, `VITE_ZPE_SITE_URL` | Front (build), opcionais | Texto |
| `SUPABASE_URL` | Functions | Texto |
| `SUPABASE_SERVICE_ROLE_KEY` | Functions | **Secret** |

Secrets do GitHub (keep-alive): `SUPABASE_URL` e `SUPABASE_ANON_KEY`.

## 4. Cronograma

Início em 07/12/2026, considerando o recesso de fim de ano (24–25/12 e 31/12–01/01). Como o código do MVP já existe, as sprints passam a ser de configuração, conteúdo, testes com usuários reais e ajustes.

| Fase | Período | Entregas | Saída |
| --- | --- | --- | --- |
| Semana 0 · Preparação | 07–11/12 | Decisões da seção 2; contas Cloudflare, Supabase, GitHub e Resend; reserva do nome `conecta-mt-india` | Endereço `pages.dev` confirmado |
| Sprint 0 · Fundação | 14–18/12 | Repositório no GitHub, projeto Supabase, migrations e seed, Pages com previews, Turnstile, SMTP, primeiro admin | Login e cadastro funcionando no `pages.dev`; RLS ativo |
| Sprint 1 · Área pública | 21/12–08/01 | Revisão visual e de textos PT/EN, conteúdo da ZPE, logos das instituições, Lighthouse | Visitante navega tudo no celular; Lighthouse > 90 |
| Sprint 2 · Área da empresa | 11–15/01 | Teste com 3 a 5 empresas reais (BR e IN) e ajustes | Cadastro completo em < 10 min |
| Sprint 3 · Gestão e admin | 18–22/01 | Convite dos usuários da gestão, teste da fila de verificação, carga das empresas mapeadas | Gestão verifica em < 1 min |
| Sprint 4 · Go-live | 25–29/01 | Testes por papel, termos publicados, limpeza dos dados de teste, treinamento | Checklist da seção 6 completo |
| Go-live | 01/02/2027 | Publicação e divulgação | Site público |

**Caminho crítico.** Política de privacidade (jurídico da FIEMT), texto oficial da ZPE e planilha de empresas mapeadas dependem de terceiros e são pedidos na Semana 0. A planilha precisa chegar até 15/01.

**Folga até a missão.** A plataforma precisa de 4 a 6 semanas de cadastros e conversas antes da missão. Se a missão for antes de meados de março de 2027, antecipar o go-live para 25/01.

## 5. Roteiro de implantação

### 5.1 Supabase

1. Criar o projeto `conecta-mt-india` na região South America (São Paulo). Guardar a senha do banco em um cofre.
2. Conferir as migrations localmente: `npx supabase start` (aplica migrations e `seed.sql`).
3. Aplicar em produção: `npx supabase link --project-ref <ref>` e `npx supabase db push`. Depois rodar `supabase/seed.sql` no SQL Editor. **Não** rodar `seed_demo.sql` em produção, a não ser para uma apresentação, e apagar depois (`delete from companies where name like '[DEMO]%'`).
4. Auth > URL Configuration: Site URL `https://conecta-mt-india.pages.dev`; redirects `https://conecta-mt-india.pages.dev/**` e `https://*.conecta-mt-india.pages.dev/**`.
5. Auth: confirmação de e-mail ligada, senha mínima de 8 caracteres. Bot protection com Turnstile e a secret key da Cloudflare.
6. Auth > SMTP: Resend (ou SMTP institucional) com remetente verificado. Traduzir os templates (confirmação, link mágico, convite, recuperação).
7. Storage: o bucket `logos` é criado pela migration 0004 (público, até 1 MB, PNG/JPG/WebP).
8. Primeiro admin: cadastrar pelo site e rodar no SQL Editor `update profiles set role = 'admin' where email = '<email>';`.
9. Regenerar os tipos: `npm run db:types`.

### 5.2 Cloudflare

1. Turnstile: criar o widget e liberar `conecta-mt-india.pages.dev` e os hostnames de preview.
2. Workers & Pages > Create > Pages > Connect to Git. Projeto `conecta-mt-india`, preset Vite, `npm run build`, saída `dist`, produção `main`.
3. Conferir o endereço atribuído. Se vier com sufixo, atualizar Supabase, Turnstile e materiais de divulgação.
4. A flag `nodejs_compat` já está no `wrangler.toml`. Os secrets ficam no painel.
5. Cadastrar as variáveis da seção 3.
6. No primeiro deploy, recarregar uma rota interna (ex.: `/empresas`) e confirmar que não dá 404.

### 5.3 GitHub

1. Proteção da `main`: merge por pull request a partir de `develop`, com o CI verde (lint, typecheck, i18n, build e busca por `service_role` no `dist`).
2. Cadastrar os secrets do keep-alive.

### 5.4 Publicação e rollback

- Fluxo: `feat/<nome>` → PR para `develop` → preview → PR para `main` → produção.
- Rollback do front e das Functions: Cloudflare Pages > Deployments > deploy anterior > Rollback.
- Banco: depois do go-live não há mudanças de esquema. Antes disso, migrations só para frente, testadas localmente.

## 6. Checklist de go-live

**Até 25/01 (D-7)**

- [ ] Migrations aplicadas e `seed.sql` rodado; sem empresas `[DEMO]`
- [ ] RLS ativo em todas as tabelas (`select tablename from pg_tables where schemaname = 'public' and not rowsecurity` vazio)
- [ ] Testes com um usuário de cada papel: visitante não vê contatos; empresa pendente não aparece; empresa não muda o próprio status, dono ou papel
- [ ] Contatos só após conexão aceita; contatos de empresa mapeada só para a gestão
- [ ] Functions recusam chamadas sem login ou com papel insuficiente
- [ ] `service_role` ausente do `dist/` (o CI confere)
- [ ] Benefícios da ZPE validados por escrito pela ZPE Cáceres
- [ ] Política de privacidade e termos aprovados pelo jurídico, publicados em PT e EN

**Até 29/01 (D-1)**

- [ ] SMTP enviando confirmação, link mágico, convite e recuperação nos dois idiomas
- [ ] Turnstile funcionando em cadastro, login, link mágico e recuperação
- [ ] `npm run i18n:check` sem pendências
- [ ] Lighthouse com performance e acessibilidade acima de 90 no mobile
- [ ] Empresas mapeadas carregadas e conferidas
- [ ] Usuários da gestão convidados e treinados (30 min)
- [ ] Keep-alive rodando
- [ ] Contas e empresas de teste apagadas (banco único)

**01/02 (D)**

- [ ] Merge `develop` → `main` e conferência do deploy
- [ ] Cadastro de uma empresa real de teste do início ao fim, verificada pela gestão e depois excluída pelo próprio painel
- [ ] Link divulgado nos sites da FIEMT e da ZPE e pelos canais da Câmara de Comércio e da CCIB

**08/02 (D+7)**

- [ ] Revisar uso do Supabase (banco, Auth, e-mails) e das Functions
- [ ] Nenhuma empresa pendente há mais de 2 dias úteis
- [ ] Retorno da gestão e das primeiras empresas

## 7. Operação

| Rotina | Frequência | Responsável |
| --- | --- | --- |
| Fila de verificação | Diária (dias úteis) | Gestão |
| Conferir o keep-alive | Semanal | Equipe técnica |
| Uso dos planos gratuitos (banco < 500 MB, e-mails, Functions) | Quinzenal | Equipe técnica |
| Relatório de conexões para a agenda da missão (CSV e tela de conexões) | Semanal a partir de fev/2027 | Gestão |
| Decidir sobre o plano Pro do Supabase (backups gerenciados, sem pausa) | Até 4 semanas antes da missão | Gestão + equipe técnica |

## 8. Riscos

| Risco | Impacto | Mitigação |
| --- | --- | --- |
| Sem backup | Perda definitiva de dados em exclusão errada ou incidente | Exclusões com confirmação e auditoria; reavaliar o plano Pro antes da missão |
| Banco único com previews | Dados de teste misturados aos reais | Contas de teste identificadas e apagadas antes do go-live |
| Recesso de fim de ano | Atraso nas respostas institucionais | Pedidos na Semana 0 com prazo explícito |
| Pedidos de conexão sem aviso por e-mail | Conversas demoram a acontecer | Painel mostra pedidos pendentes; avaliar notificação após o go-live |
| Missão antes de meados de março | Pouco tempo para cadastros | Go-live em 25/01 |
| Bundle inicial de ~250 KB (gzip) | Lighthouse abaixo de 90 em celulares fracos | Áreas logadas e telas de login já carregam sob demanda; medir na Sprint 1 |
