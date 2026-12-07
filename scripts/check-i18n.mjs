// Confere as traduções: mesmas chaves em pt.json e en.json, e todas as chaves
// fixas usadas no código (t('...')) existem. Uso: npm run i18n:check
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const load = (f) => JSON.parse(readFileSync(new URL(`../src/i18n/${f}`, import.meta.url), 'utf8'));
const PLURAL = /_(zero|one|two|few|many|other)$/;

function flatten(obj, prefix = '', out = new Set()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out.add(key.replace(PLURAL, ''));
  }
  return out;
}

const pt = flatten(load('pt.json'));
const en = flatten(load('en.json'));
const problems = [];
for (const k of pt) if (!en.has(k)) problems.push(`falta em en.json: ${k}`);
for (const k of en) if (!pt.has(k)) problems.push(`falta em pt.json: ${k}`);

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, files);
    else if (/\.(ts|tsx)$/.test(name)) files.push(p);
  }
  return files;
}

const used = new Set();
for (const file of walk(fileURLToPath(new URL('../src', import.meta.url)))) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/\b(?:t|text)\(\s*'([a-zA-Z][\w.]*)'/g)) used.add(m[1]);
}
for (const k of used) {
  if (!k.includes('.')) continue; // nomes de campos de formulário, não chaves
  if (!pt.has(k)) problems.push(`chave usada no código e ausente: ${k}`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`i18n ok: ${pt.size} chaves, ${used.size} usadas no código.`);
