#!/usr/bin/env node
// Gera dados simulados para testar o Conecta MT–Índia.
//
//   npm run sim:seed                      # 60 empresas (padrão)
//   npm run sim:seed -- --empresas=120    # outra quantidade
//   npm run sim:seed -- --semente=7       # outro sorteio (mesma semente = mesmos dados)
//   npm run sim:clean                     # remove tudo o que o script criou
//
// Tudo o que é criado fica marcado: e-mails @conecta.test e sites *.example.com.
// Por segurança, só roda contra o Supabase local. Para outro endereço é preciso
// passar --permitir-remoto (lembre que o projeto usa banco único com a produção).
//
// Credenciais lidas, nesta ordem: variáveis SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY,
// arquivo .dev.vars, ou `npx supabase status`.
import { createClient } from '@supabase/supabase-js';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);
const TOTAL = Math.max(4, Number(args.empresas ?? 60));
const SEED = Number(args.semente ?? 2026);
const DOMAIN = 'conecta.test';
const PASSWORD = 'Simula@2026';

// ------------------------------------------------------------------ conexão

function readEnvFile(path) {
  if (!existsSync(path)) return {};
  return Object.fromEntries(
    readFileSync(path, 'utf8')
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
      .map((l) => {
        const i = l.indexOf('=');
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')];
      }),
  );
}

function credentials() {
  let url = process.env.SUPABASE_URL;
  let key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const v = readEnvFile('.dev.vars');
    url ||= v.SUPABASE_URL;
    key ||= v.SUPABASE_SERVICE_ROLE_KEY;
  }
  if (!url || !key) {
    try {
      const out = execSync('npx supabase status -o env', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const get = (n) => (out.match(new RegExp(`^${n}="([^"]+)"`, 'm'))?.[1] ?? '').replace(/\s/g, '');
      url ||= get('API_URL');
      key ||= get('SERVICE_ROLE_KEY');
    } catch {
      /* sem Supabase local */
    }
  }
  if (!url || !key) {
    console.error('Não encontrei as credenciais. Rode `npx supabase start` ou crie o .dev.vars.');
    process.exit(1);
  }
  const host = new URL(url).hostname;
  if (!['localhost', '127.0.0.1'].includes(host) && !args['permitir-remoto']) {
    console.error(`Recusado: ${url} não é local. Use --permitir-remoto se tiver certeza (banco único = produção).`);
    process.exit(1);
  }
  return { url, key };
}

const { url, key } = credentials();
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

// ------------------------------------------------------------------ sorteio reproduzível

let state = SEED >>> 0;
function rand() {
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min, max) => min + Math.floor(rand() * (max - min + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const sample = (arr, n) => [...arr].sort(() => rand() - 0.5).slice(0, n);
const weighted = (entries) => {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of entries) if ((r -= w) <= 0) return v;
  return entries[0][0];
};
const daysAgo = (d) => new Date(Date.now() - d * 86400000 - int(0, 86399) * 1000).toISOString();
const slug = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Executa fn em lotes de `size` em paralelo. */
async function pool(items, size, fn) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}
function check(res, what) {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

// ------------------------------------------------------------------ documentos

const usedTax = new Set();
function cnpj() {
  for (;;) {
    const d = [...Array.from({ length: 8 }, () => int(0, 9)), 0, 0, 0, 1];
    const dv = (ds) => {
      const w = ds.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
      const s = ds.reduce((a, x, i) => a + x * w[i], 0) % 11;
      return s < 2 ? 0 : 11 - s;
    };
    d.push(dv(d));
    d.push(dv(d));
    const s = d.join('');
    if (/^(\d)\1+$/.test(s) || usedTax.has(s)) continue;
    usedTax.add(s);
    return s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  }
}
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const digits = (n) => Array.from({ length: n }, () => int(0, 9)).join('');
const letters = (n) => Array.from({ length: n }, () => pick([...LETTERS])).join('');
function indianId(stateCode) {
  for (;;) {
    const id = chance(0.6)
      ? `${pick(['U', 'L'])}${digits(5)}${stateCode}${int(1985, 2022)}${pick(['PTC', 'PLC'])}${digits(6)}`
      : `${digits(2)}${letters(5)}${digits(4)}${pick([...LETTERS])}${int(1, 9)}Z${pick([...LETTERS, ...'0123456789'])}`;
    if (usedTax.has(id)) continue;
    usedTax.add(id);
    return id;
  }
}

// ------------------------------------------------------------------ vocabulário

const BR_PLACES = [
  ['MT', 'Cuiabá', 18], ['MT', 'Várzea Grande', 5], ['MT', 'Rondonópolis', 8], ['MT', 'Sinop', 7],
  ['MT', 'Sorriso', 7], ['MT', 'Lucas do Rio Verde', 6], ['MT', 'Cáceres', 6], ['MT', 'Primavera do Leste', 4],
  ['MT', 'Tangará da Serra', 4], ['MT', 'Nova Mutum', 4], ['MT', 'Campo Novo do Parecis', 3], ['MT', 'Barra do Garças', 3],
  ['SP', 'São Paulo', 5], ['GO', 'Rio Verde', 3], ['PR', 'Curitiba', 2], ['MS', 'Campo Grande', 2], ['SC', 'Joinville', 1],
];
const IN_PLACES = [
  ['Maharashtra', 'Mumbai', 'MH', 8], ['Maharashtra', 'Pune', 'MH', 4], ['Gujarat', 'Ahmedabad', 'GJ', 6],
  ['Gujarat', 'Surat', 'GJ', 3], ['Karnataka', 'Bengaluru', 'KA', 5], ['Tamil Nadu', 'Chennai', 'TN', 4],
  ['Telangana', 'Hyderabad', 'TG', 5], ['Delhi', 'New Delhi', 'DL', 5], ['West Bengal', 'Kolkata', 'WB', 2],
  ['Punjab', 'Ludhiana', 'PB', 2],
];
const BR_SECTORS = [['agro', 30], ['alimentos', 14], ['mineracao', 8], ['energia', 9], ['textil', 7], ['logistica', 8], ['maquinas', 5], ['construcao', 4], ['ti', 5], ['servicos', 4], ['quimica', 3], ['farma', 3]];
const IN_SECTORS = [['farma', 14], ['alimentos', 14], ['textil', 12], ['maquinas', 10], ['automotivo', 10], ['ti', 10], ['quimica', 9], ['agro', 8], ['energia', 6], ['mineracao', 4], ['construcao', 3]];

const BR_WORDS = {
  agro: ['Agropecuária', 'Grãos', 'Sementes', 'Fazendas Reunidas', 'Agrícola'], alimentos: ['Alimentos', 'Frigorífico', 'Agroindústria', 'Laticínios'],
  mineracao: ['Mineração', 'Mineradora'], farma: ['Farmacêutica', 'Laboratório'], quimica: ['Fertilizantes', 'Química'],
  textil: ['Têxtil', 'Fiação', 'Algodoeira'], energia: ['Bioenergia', 'Energia Solar', 'Etanol'], maquinas: ['Máquinas Agrícolas', 'Implementos', 'Metalúrgica'],
  automotivo: ['Autopeças'], construcao: ['Construtora', 'Engenharia'], ti: ['Tecnologia', 'Sistemas', 'Agrotech'],
  logistica: ['Logística', 'Transportes', 'Armazéns Gerais'], servicos: ['Consultoria', 'Trading'],
};
const BR_NAMES = ['Cerrado', 'Pantanal', 'Araguaia', 'Chapada', 'Teles Pires', 'Xingu', 'Parecis', 'Rio Verde', 'Vale do Jauru', 'Serra Azul', 'Ipê', 'Buriti', 'Tuiuiú', 'Guaporé', 'Juruena', 'Aroeira', 'Bandeirantes', 'Planalto'];
const IN_WORDS = {
  agro: ['Agro Commodities', 'Agri Exports', 'Pulses'], alimentos: ['Edible Oils', 'Foods', 'Agro Foods'], mineracao: ['Minerals', 'Metals & Mining'],
  farma: ['Pharmaceuticals', 'Lifesciences', 'Healthcare'], quimica: ['Chemicals', 'Fertilisers'], textil: ['Textiles', 'Spinning Mills', 'Cotton Mills'],
  energia: ['Renewables', 'Green Energy'], maquinas: ['Tractors', 'Engineering', 'Pumps'], automotivo: ['Auto Components', 'Motors'],
  construcao: ['Infra Projects', 'Constructions'], ti: ['Infotech', 'Software Solutions', 'Digital'], logistica: ['Logistics', 'Shipping'], servicos: ['Trading Co', 'Consultants'],
};
const IN_NAMES = ['Sharma', 'Patel', 'Reddy', 'Mehta', 'Iyer', 'Gupta', 'Kapoor', 'Rao', 'Desai', 'Bansal', 'Agarwal', 'Shah', 'Nair', 'Joshi', 'Malhotra', 'Bharat', 'Shree', 'Ganga', 'Indus', 'Deccan', 'Sahyadri', 'Kaveri'];

// Produtos por setor: [pt, en, hs, lado do Brasil]
const CATALOG = {
  agro: [['Soja em grão', 'Soybeans', '1201', 'oferta'], ['Milho', 'Maize', '1005', 'oferta'], ['Algodão em pluma', 'Raw cotton', '5201', 'oferta'], ['Feijão e leguminosas', 'Pulses', '0713', 'oferta'], ['Gergelim', 'Sesame seeds', '1207', 'oferta']],
  alimentos: [['Óleo de soja bruto', 'Crude soybean oil', '1507', 'oferta'], ['Carne bovina congelada', 'Frozen beef', '0202', 'oferta'], ['Carne de frango', 'Poultry meat', '0207', 'oferta'], ['Açúcar VHP', 'Raw sugar', '1701', 'oferta'], ['Especiarias', 'Spices', '0910', 'demanda'], ['Chá preto', 'Black tea', '0902', 'demanda']],
  mineracao: [['Minério de ferro', 'Iron ore', '2601', 'oferta'], ['Ouro', 'Gold', '7108', 'oferta'], ['Calcário agrícola', 'Limestone', '2521', 'oferta'], ['Minério de manganês', 'Manganese ore', '2602', 'oferta']],
  farma: [['Princípios ativos farmacêuticos', 'Active pharmaceutical ingredients', '2941', 'demanda'], ['Medicamentos genéricos', 'Generic medicines', '3004', 'demanda'], ['Vacinas veterinárias', 'Veterinary vaccines', '3002', 'demanda']],
  quimica: [['Fertilizantes NPK', 'NPK fertilisers', '3105', 'demanda'], ['Ureia', 'Urea', '3102', 'demanda'], ['Defensivos agrícolas', 'Agrochemicals', '3808', 'demanda'], ['Corantes têxteis', 'Textile dyes', '3204', 'demanda']],
  textil: [['Fios de algodão', 'Cotton yarn', '5205', 'demanda'], ['Tecidos de algodão', 'Cotton fabrics', '5208', 'demanda'], ['Pluma de algodão', 'Cotton lint', '5201', 'oferta']],
  energia: [['Etanol', 'Ethanol', '2207', 'oferta'], ['Biodiesel', 'Biodiesel', '3826', 'oferta'], ['Painéis solares', 'Solar panels', '8541', 'demanda'], ['Pellets de biomassa', 'Biomass pellets', '4401', 'oferta']],
  maquinas: [['Tratores compactos', 'Compact tractors', '8701', 'demanda'], ['Implementos agrícolas', 'Farm implements', '8432', 'demanda'], ['Bombas de irrigação', 'Irrigation pumps', '8413', 'demanda']],
  automotivo: [['Autopeças', 'Auto parts', '8708', 'demanda'], ['Motocicletas', 'Motorcycles', '8711', 'demanda']],
  construcao: [['Aço para construção', 'Construction steel', '7214', 'demanda'], ['Cimento', 'Cement', '2523', 'oferta']],
  ti: [['Software de gestão agrícola', 'Farm management software', null, 'demanda'], ['Serviços de TI', 'IT services', null, 'demanda']],
  logistica: [['Armazenagem de grãos', 'Grain storage', null, 'oferta'], ['Frete rodoviário', 'Road freight', null, 'oferta']],
  servicos: [['Consultoria em comércio exterior', 'Foreign trade consulting', null, 'oferta']],
};

const BR_FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Larissa', 'Marcos', 'Natália', 'Otávio', 'Patrícia', 'Rafael', 'Sabrina', 'Thiago', 'Vanessa', 'Wellington'];
const BR_LAST = ['Silva', 'Souza', 'Oliveira', 'Pereira', 'Almeida', 'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Rocha', 'Barbosa', 'Moraes', 'Teixeira', 'Campos', 'Arruda'];
const IN_FIRST = ['Aarav', 'Ananya', 'Arjun', 'Diya', 'Ishaan', 'Kavya', 'Rohan', 'Priya', 'Vikram', 'Neha', 'Siddharth', 'Pooja', 'Karan', 'Meera', 'Rahul', 'Sneha'];
const BR_POS = ['Diretor comercial', 'Gerente de exportação', 'CEO', 'Gerente de compras', 'Analista de comércio exterior', 'Sócio-diretor'];
const IN_POS = ['Managing Director', 'Head of Procurement', 'Export Manager', 'Business Development Manager', 'CEO', 'Director, International Trade'];
const REJECTIONS = ['CNPJ não confere com a razão social informada.', 'Site e contato não puderam ser confirmados.', 'Empresa com situação cadastral inativa na Receita.', 'Cadastro duplicado de outra empresa já verificada.'];

const BR_INTEREST = [['exportacao', 0.6], ['investimento', 0.25], ['joint_venture', 0.2], ['tecnologia', 0.2], ['distribuicao', 0.15], ['importacao', 0.15]];
const IN_INTEREST = [['importacao', 0.55], ['instalacao_zpe', 0.35], ['investimento', 0.3], ['joint_venture', 0.25], ['tecnologia', 0.2], ['distribuicao', 0.2]];
const INTEREST_TEXT = {
  exportacao: ['Ampliar exportações para o mercado indiano.', 'Expand exports to Brazil and Latin America.'],
  importacao: ['Importar insumos com melhor custo.', 'Source reliable Brazilian suppliers on long-term contracts.'],
  investimento: ['Atrair sócio investidor para ampliar a capacidade.', 'Invest in processing capacity in Mato Grosso.'],
  joint_venture: ['Formar joint venture com parceiro indiano.', 'Form a joint venture with a Brazilian partner.'],
  instalacao_zpe: ['Avaliar unidade na ZPE de Cáceres.', 'Assess a manufacturing unit in the Cáceres ZPE.'],
  tecnologia: ['Buscar tecnologia para agricultura de precisão.', 'Transfer technology and set up local support.'],
  distribuicao: ['Distribuir produtos no Centro-Oeste.', 'Appoint distributors for the Brazilian market.'],
};
const TICKETS = ['US$ 500 mil – 1 milhão', 'US$ 1–5 milhões', 'US$ 5–20 milhões', 'Acima de US$ 20 milhões'];

// ------------------------------------------------------------------ limpeza

async function listSimUsers() {
  const users = [];
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users.filter((u) => u.email?.endsWith(`@${DOMAIN}`)));
    if (data.users.length < 1000) break;
  }
  return users;
}

async function cleanup() {
  const users = await listSimUsers();
  const ids = users.map((u) => u.id);
  const companyIds = [];
  for (let i = 0; i < ids.length; i += 100) {
    const owned = check(await db.from('companies').select('id').in('owner_id', ids.slice(i, i + 100)), 'listar empresas');
    companyIds.push(...owned.map((c) => c.id));
  }
  const mapped = check(await db.from('companies').select('id').is('owner_id', null).like('website', '%.example.com%'), 'listar mapeadas');
  companyIds.push(...mapped.map((c) => c.id));

  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    check(await db.from('opportunities').delete().in('created_by', chunk), 'apagar oportunidades');
    check(await db.from('audit_log').delete().in('actor_id', chunk), 'apagar auditoria');
  }
  if (mapped.length) check(await db.from('companies').delete().in('id', mapped.map((c) => c.id)), 'apagar mapeadas');
  await pool(ids, 8, (id) => db.auth.admin.deleteUser(id));
  // A exclusão gera registros "company.delete" no audit_log; não fazem sentido para dados simulados.
  for (let i = 0; i < companyIds.length; i += 100) {
    await db.from('audit_log').delete().in('entity_id', companyIds.slice(i, i + 100));
  }
  return { users: ids.length, companies: companyIds.length };
}

// ------------------------------------------------------------------ geração

async function createUser(email, fullName, locale) {
  const { data, error } = await db.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName, locale },
  });
  if (error) throw new Error(`usuário ${email}: ${error.message}`);
  return data.user.id;
}

function personName(country) {
  return country === 'BR' ? `${pick(BR_FIRST)} ${pick(BR_LAST)}` : `${pick(IN_FIRST)} ${pick(IN_NAMES.slice(0, 15))}`;
}

function buildCompany(i, country) {
  const sector = weighted(country === 'BR' ? BR_SECTORS : IN_SECTORS);
  const place = country === 'BR' ? weighted(BR_PLACES.map((p) => [p, p[2]])) : weighted(IN_PLACES.map((p) => [p, p[3]]));
  const word = pick((country === 'BR' ? BR_WORDS : IN_WORDS)[sector] ?? ['Group']);
  const base = pick(country === 'BR' ? BR_NAMES : IN_NAMES);
  const trade = country === 'BR' ? `${word} ${base}` : `${base} ${word}`;
  const name = country === 'BR' ? `${trade} ${pick(['Ltda', 'S.A.', 'Ltda'])}` : `${trade} ${pick(['Pvt Ltd', 'Ltd', 'Private Limited'])}`;
  const mapped = chance(0.15);
  const status = weighted([['verificada', 70], ['pendente', 20], ['rejeitada', 10]]);
  const createdDays = int(3, 120);
  const products = buildProducts(country, sector);
  const interests = sample(country === 'BR' ? BR_INTEREST : IN_INTEREST, 3).filter(([, p]) => chance(p + 0.15)).map(([k]) => k);
  const wantsZpe = country === 'IN' ? interests.includes('instalacao_zpe') || chance(0.15) : false;
  const [state, city] = country === 'BR' ? place : [place[0], place[1]];
  const site = `https://${slug(trade)}-${i}.example.com`;
  const productNames = products.slice(0, 2).map((p) => (country === 'BR' ? p.name.toLowerCase() : p.name.toLowerCase()));
  const city2 = country === 'BR' ? `${city}/${state}` : `${city}, ${state}`;

  return {
    key: i,
    sector,
    mapped,
    country,
    row: {
      name: `${name}`.replace(/\s+/g, ' '),
      trade_name: trade,
      country,
      state,
      city,
      tax_id: mapped && chance(0.3) ? null : country === 'BR' ? cnpj() : indianId(place[2]),
      sector_id: sector,
      size: weighted([['micro', 10], ['pequena', 30], ['media', 35], ['grande', 25]]),
      description:
        country === 'BR' || chance(0.1)
          ? `${trade} atua em ${city2} com ${productNames.join(' e ') || 'serviços'}. Buscamos compradores, investidores e parceiros na Índia.`
          : null,
      description_en:
        country === 'IN' || chance(0.7)
          ? `${trade} is based in ${city2}${productNames.length ? `, working with ${productNames.join(' and ')}` : ''}. We are looking for long-term partners ${country === 'IN' ? 'in Brazil' : 'in India'}.`
          : null,
      website: site,
      wants_zpe: wantsZpe,
      status: mapped && status === 'rejeitada' ? 'verificada' : status,
      source: mapped ? 'mapeada' : 'cadastro',
      rejection_reason: status === 'rejeitada' && !mapped ? pick(REJECTIONS) : null,
      terms_accepted_at: mapped ? null : daysAgo(createdDays),
      created_at: daysAgo(createdDays),
    },
    products,
    interests,
    createdDays,
    domain: new URL(site).hostname,
  };
}

function buildProducts(country, sector) {
  const own = CATALOG[sector] ?? [];
  const extraSector = pick(Object.keys(CATALOG));
  const options = [...sample(own, int(1, Math.min(3, own.length))), ...(chance(0.3) ? sample(CATALOG[extraSector], 1).map((p) => ({ p, s: extraSector })) : [])];
  return options.map((o) => {
    const [pt, en, hs, brSide] = o.p ?? o;
    const s = o.s ?? sector;
    const opposite = brSide === 'oferta' ? 'demanda' : 'oferta';
    const kind = country === 'BR' ? (chance(0.85) ? brSide : opposite) : chance(0.85) ? opposite : brSide;
    const service = hs === null;
    return {
      kind,
      name: country === 'BR' ? pt : en,
      hs_code: hs && chance(0.85) ? (chance(0.5) ? hs : `${hs}${digits(2)}`) : null,
      sector_id: s,
      volume: service ? null : String(pick([500, 1000, 2500, 5000, 10000, 30000, 60000])),
      unit: service ? (country === 'BR' ? 'contrato' : 'contract') : pick(['t', 't', 'un', 'kg']),
      frequency: country === 'BR' ? pick(['mensal', 'trimestral', 'anual', 'por safra']) : pick(['monthly', 'quarterly', 'yearly']),
      description: chance(0.5) ? (country === 'BR' ? 'Entrega FOB, certificação de origem disponível.' : 'CIF Indian port, quality certificate required.') : null,
    };
  });
}

async function main() {
  console.log(`Supabase: ${url}`);
  const removed = await cleanup();
  if (removed.users || removed.companies) console.log(`Removidos dados anteriores: ${removed.users} usuários, ${removed.companies} empresas.`);
  if (args.limpar) return console.log('Limpeza concluída.');

  const institutions = check(await db.from('institutions').select('id, acronym'), 'instituições');
  const sectors = check(await db.from('sectors').select('id'), 'setores');
  if (!institutions.length || !sectors.length) throw new Error('Rode o seed.sql antes (instituições e setores).');
  const inst = Object.fromEntries(institutions.map((i) => [i.acronym, i.id]));

  // Admin e gestão
  const adminId = await createUser(`admin@${DOMAIN}`, 'Admin Simulação', 'pt');
  check(await db.from('profiles').update({ role: 'admin' }).eq('id', adminId), 'admin');
  const staffDefs = [
    ['FIEMT', 'Ana Paula Ribeiro', 'gestao.fiemt'], ['ZPE', 'Carlos Henrique Duarte', 'gestao.zpe'],
    ['CCMT', 'Juliana Moraes', 'gestao.ccmt'], ['CCIB', 'Rohan Mehta', 'gestao.ccib'],
  ].filter(([a]) => inst[a]);
  const staff = await pool(staffDefs, 4, async ([acronym, nameStaff, login]) => {
    const id = await createUser(`${login}@${DOMAIN}`, nameStaff, acronym === 'CCIB' ? 'en' : 'pt');
    check(await db.from('profiles').update({ role: 'gestao', institution_id: inst[acronym] }).eq('id', id), 'gestão');
    return { id, institution: inst[acronym], acronym, email: `${login}@${DOMAIN}` };
  });
  // Conta criada sem empresa: serve para testar a transferência de empresa mapeada.
  await createUser(`sem.empresa@${DOMAIN}`, 'Usuário Sem Empresa', 'pt');

  // Empresas
  const brCount = Math.round(TOTAL * 0.6);
  const specs = Array.from({ length: TOTAL }, (_, i) => buildCompany(i + 1, i < brCount ? 'BR' : 'IN'));
  // Garante pelo menos uma empresa verificada com dono em cada país (logins de teste).
  for (const c of ['BR', 'IN']) {
    const s = specs.find((x) => x.country === c);
    Object.assign(s, { mapped: false });
    Object.assign(s.row, { status: 'verificada', source: 'cadastro', rejection_reason: null, terms_accepted_at: s.row.created_at });
  }
  let n = 0;
  await pool(specs.filter((s) => !s.mapped), 8, async (s) => {
    const num = String(++n).padStart(2, '0');
    s.login = `empresa${num}.${s.country.toLowerCase()}@${DOMAIN}`;
    s.contactName = personName(s.country);
    s.row.owner_id = await createUser(s.login, s.contactName, s.country === 'BR' ? 'pt' : 'en');
  });

  const inserted = check(await db.from('companies').insert(specs.map((s) => ({ owner_id: null, ...s.row }))).select('id, name'), 'empresas');
  specs.forEach((s, i) => (s.id = inserted[i].id));

  // Quem verificou e quando (um update sem mudar o status não passa pela regra de reset)
  const reviewed = specs.filter((s) => s.row.status !== 'pendente');
  const audit = [];
  await pool(reviewed, 10, async (s) => {
    const who = pick(staff);
    const at = daysAgo(Math.max(0, s.createdDays - int(1, 3)));
    audit.push({ actor_id: who.id, action: 'company.status', entity: 'companies', entity_id: s.id, payload: { status: { old: 'pendente', new: s.row.status } }, created_at: at });
    check(await db.from('companies').update({ verified_by: who.id, verified_institution_id: who.institution, verified_at: at }).eq('id', s.id), 'verificação');
  });

  // Produtos, interesses, contatos
  const products = specs.flatMap((s) => s.products.map((p) => ({ ...p, company_id: s.id, created_at: daysAgo(int(0, s.createdDays)) })));
  check(await db.from('products').insert(products), 'produtos');
  const interests = specs.flatMap((s) =>
    s.interests.map((k) => ({
      company_id: s.id,
      kind: k,
      description: INTEREST_TEXT[k][s.country === 'BR' ? 0 : 1],
      ticket_range: ['investimento', 'joint_venture', 'instalacao_zpe'].includes(k) && chance(0.7) ? pick(TICKETS) : null,
    })),
  );
  check(await db.from('interests').insert(interests), 'interesses');
  const contacts = specs.flatMap((s) =>
    Array.from({ length: int(1, 3) }, (_, i) => {
      const nm = i === 0 && s.contactName ? s.contactName : personName(s.country);
      const br = s.country === 'BR';
      const ddd = pick(['65', '66', '11', '64']);
      return {
        company_id: s.id,
        name: nm,
        position: pick(br ? BR_POS : IN_POS),
        email: `${slug(nm).replace(/-/g, '.')}@${s.domain}`,
        phone: br ? `+55 ${ddd} 3${digits(3)}-${digits(4)}` : `+91 ${int(20, 80)} ${digits(4)} ${digits(4)}`,
        whatsapp: chance(0.8) ? (br ? `+55 ${ddd} 9${digits(4)}-${digits(4)}` : `+91 9${digits(4)} ${digits(5)}`) : null,
        languages: br ? (chance(0.3) ? ['português', 'inglês', 'espanhol'] : ['português', 'inglês']) : ['English', 'Hindi', ...(chance(0.3) ? [pick(['Gujarati', 'Marathi', 'Tamil', 'Telugu'])] : [])],
        is_primary: i === 0,
      };
    }),
  );
  check(await db.from('contacts').insert(contacts), 'contatos');

  // Conexões entre empresas verificadas com dono
  const active = specs.filter((s) => s.row.status === 'verificada' && !s.mapped);
  const pairs = new Map();
  for (const s of active.filter((x) => x.country === 'IN')) {
    const others = active.filter((o) => o.country === 'BR');
    const matching = others.filter((o) => o.sector === s.sector || o.products.some((p) => s.products.some((q) => p.hs_code && q.hs_code && p.hs_code.slice(0, 4) === q.hs_code.slice(0, 4))));
    for (const o of sample(matching.length ? matching : others, int(1, 3))) {
      const [from, to] = chance(0.5) ? [s, o] : [o, s];
      const k = [from.id, to.id].sort().join();
      if (!pairs.has(k)) pairs.set(k, { from, to });
    }
  }
  const pairList = [...pairs.values()];
  // As duas empresas de teste sempre têm um pedido recebido aguardando resposta.
  const testBr = active.find((s) => s.country === 'BR');
  const testIn = active.find((s) => s.country === 'IN');
  const reqs = pairList.length
    ? check(
        await db.from('connection_requests').insert(
          pairList.map(({ from, to }) => ({
            from_company: from.id,
            to_company: to.id,
            message: from.country === 'BR' ? `Olá! A ${from.row.trade_name} tem interesse em conversar sobre ${pick(from.products)?.name.toLowerCase() ?? 'parcerias'}.` : `Hello, ${from.row.trade_name} would like to discuss a partnership with your team ahead of the mission.`,
          })),
        ).select('id, from_company, to_company'),
        'conexões',
      )
    : [];
  const statusCount = { enviado: 0, aceito: 0, recusado: 0 };
  await pool(reqs, 10, async (r) => {
    const isTestPending = [testBr.id, testIn.id].includes(r.to_company) && statusCount.enviado < 2 && chance(0.6);
    const status = isTestPending ? 'enviado' : weighted([['aceito', 45], ['enviado', 35], ['recusado', 20]]);
    statusCount[status]++;
    const created = daysAgo(int(1, 40));
    check(await db.from('connection_requests').update({ status, created_at: created }).eq('id', r.id), 'conexão');
    if (status !== 'enviado') {
      const responded = new Date(new Date(created).getTime() + int(1, 5) * 86400000).toISOString();
      check(await db.from('connection_requests').update({ responded_at: responded }).eq('id', r.id), 'resposta');
    }
  });

  // Oportunidades publicadas pela gestão
  const opp = [
    ['Rodada de negócios: soja e farelo para processadoras indianas', 'exportacao', 'agro', 'IN', 'FIEMT', true, 45],
    ['Instalação de fiação de algodão na ZPE de Cáceres', 'instalacao_zpe', 'textil', 'IN', 'ZPE', true, 90],
    ['Fornecedores de princípios ativos para distribuidores de MT', 'importacao', 'farma', 'IN', 'CCMT', true, 30],
    ['Joint venture em máquinas agrícolas compactas', 'joint_venture', 'maquinas', 'IN', 'FIEMT', true, 60],
    ['Etanol e biocombustíveis: compradores indianos', 'exportacao', 'energia', 'IN', 'CCMT', true, 20],
    ['Investment call: food processing plant in the Cáceres ZPE', 'investimento', 'alimentos', 'IN', 'CCIB', true, 75],
    ['Tecnologia para agricultura de precisão', 'tecnologia', 'ti', 'IN', 'FIEMT', true, null],
    ['Distribuição de motocicletas e autopeças no Centro-Oeste', 'distribuicao', 'automotivo', 'IN', 'CCMT', true, -5],
    ['Minério de ferro e manganês para siderúrgicas indianas', 'exportacao', 'mineracao', 'IN', 'FIEMT', true, 40],
    ['Fertilizantes: parcerias de fornecimento para a safra 2027/28', 'importacao', 'quimica', 'IN', 'ZPE', false, 120],
  ];
  const staffBy = Object.fromEntries(staff.map((s) => [s.acronym, s]));
  check(
    await db.from('opportunities').insert(
      opp.map(([title, kind, sector, target, acr, pub, days]) => {
        const who = staffBy[acr] ?? staff[0];
        return {
          title,
          kind,
          sector_id: sector,
          target_country: target,
          institution_id: who.institution,
          created_by: who.id,
          is_published: pub,
          expires_at: days === null ? null : new Date(Date.now() + days * 86400000).toISOString().slice(0, 10),
          description: title.startsWith('Investment')
            ? 'Indian food processors are invited to assess a plant in the Cáceres ZPE, with local soybean and corn supply.'
            : 'A gestão vai organizar reuniões entre as empresas interessadas antes da missão. Atualize seus produtos e interesses para entrar na agenda.',
          created_at: daysAgo(int(2, 50)),
        };
      }),
    ),
    'oportunidades',
  );

  // Auditoria simulada (verificações e convites)
  for (const s of staff) audit.push({ actor_id: adminId, action: 'user.invite', entity: 'profiles', entity_id: s.id, payload: { email: s.email, role: 'gestao' }, created_at: daysAgo(130) });
  check(await db.from('audit_log').insert(audit), 'auditoria');

  // Resumo
  const count = (f) => specs.filter(f).length;
  console.log('\nDados simulados criados:');
  console.table({
    'Empresas BR': count((s) => s.country === 'BR'),
    'Empresas IN': count((s) => s.country === 'IN'),
    Verificadas: count((s) => s.row.status === 'verificada'),
    Pendentes: count((s) => s.row.status === 'pendente'),
    Rejeitadas: count((s) => s.row.status === 'rejeitada'),
    Mapeadas: count((s) => s.mapped),
    Produtos: products.length,
    Interesses: interests.length,
    Contatos: contacts.length,
    'Conexões aceitas': statusCount.aceito,
    'Conexões pendentes': statusCount.enviado,
    'Conexões recusadas': statusCount.recusado,
    Oportunidades: opp.length,
  });
  const pending = specs.find((s) => s.row.status === 'pendente' && s.login);
  console.log(`\nSenha de todas as contas: ${PASSWORD}`);
  console.table([
    { papel: 'Admin', email: `admin@${DOMAIN}` },
    ...staff.map((s) => ({ papel: `Gestão (${s.acronym})`, email: s.email })),
    { papel: 'Empresa BR verificada', email: testBr.login, empresa: testBr.row.trade_name },
    { papel: 'Empresa IN verificada', email: testIn.login, empresa: testIn.row.trade_name },
    ...(pending ? [{ papel: 'Empresa pendente', email: pending.login, empresa: pending.row.trade_name }] : []),
    { papel: 'Conta sem empresa', email: `sem.empresa@${DOMAIN}` },
  ]);
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
