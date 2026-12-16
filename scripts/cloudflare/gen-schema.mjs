// Generates the D1 (SQLite) schema for Jua from Supabase's live schema (PostgREST OpenAPI) plus the
// unique rules and indexes in packages/supabase/migrations. Writes:
//   packages/d1/schema.sql            the CREATE TABLE / INDEX statements for D1
//   apps/web/src/lib/db/schema.json   column types and relationships, used by the D1 query client
//
//   node scripts/cloudflare/gen-schema.mjs <openapi.json>
// (get openapi.json with: GET <SUPABASE_URL>/rest/v1/  Accept: application/openapi+json, service key)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const api = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const defs = api.definitions ?? {};

// ---------------------------------------------------------------- unique rules and indexes from the migrations
const migDir = path.join(REPO, 'packages', 'supabase', 'migrations');
const sql = fs
  .readdirSync(migDir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => fs.readFileSync(path.join(migDir, f), 'utf8'))
  .join('\n')
  .replace(/\r\n/g, '\n') // some migrations have Windows line endings
  .replace(/--[^\n]*/g, ''); // comments out

const uniques = new Map(); // table -> Set of "a,b"
const addUnique = (t, cols, where = '') => {
  if (!uniques.has(t)) uniques.set(t, new Map());
  uniques.get(t).set(cols.join(','), where);
};
const indexes = []; // { name, table, cols, unique, where }

// create table blocks: table-level unique (...) / primary key (...), and inline column unique
const tableRe = /create table (?:if not exists )?(?:public\.)?([a-z_][a-z0-9_]*)\s*\(([\s\S]*?)\n\);/gi;
for (const m of sql.matchAll(tableRe)) {
  const t = m[1];
  const body = m[2];
  for (const u of body.matchAll(/(?:^|,)\s*(?:constraint [a-z_]+ )?unique\s*\(([^)]+)\)/gim)) addUnique(t, u[1].split(',').map((s) => s.trim()));
  for (const line of body.split(/,\n/)) {
    const c = /^\s*([a-z_][a-z0-9_]*)\s+[a-z]/i.exec(line);
    if (c && /\bunique\b/i.test(line) && !/^\s*(unique|constraint|primary)/i.test(line)) addUnique(t, [c[1]]);
  }
}
// alter table ... add column x ... unique
for (const m of sql.matchAll(/alter table (?:if exists )?(?:public\.)?([a-z_][a-z0-9_]*)\s+add column (?:if not exists )?([a-z_][a-z0-9_]*)[^;,]*\bunique\b/gi)) addUnique(m[1], [m[2]]);
// alter table ... add constraint ... unique (a, b)
for (const m of sql.matchAll(/alter table (?:if exists )?(?:public\.)?([a-z_][a-z0-9_]*)\s+add constraint [a-z_]+ unique\s*\(([^)]+)\)/gi)) addUnique(m[1], m[2].split(',').map((s) => s.trim()));
// create [unique] index [if not exists] name on table (cols) [where ...]
for (const m of sql.matchAll(/create (unique )?index (?:if not exists )?([a-z0-9_]+) on (?:public\.)?([a-z_][a-z0-9_]*)\s*(?:using [a-z]+\s*)?\(([^;]+?)\)\s*(where [^;]+)?;/gi)) {
  const cols = m[4].split(',').map((s) => s.trim());
  if (cols.some((c) => /[()]/.test(c) && !/^(lower|upper)\(/i.test(c))) continue; // expression indexes D1 can't use as-is
  indexes.push({ name: m[2], table: m[3], cols, unique: Boolean(m[1]), where: (m[5] ?? '').trim() });
  if (m[1] && !m[5]) addUnique(m[3], cols);
}
// dropped indexes
for (const m of sql.matchAll(/drop index (?:if exists )?([a-z0-9_]+)/gi)) {
  const i = indexes.findIndex((x) => x.name === m[1]);
  if (i >= 0) indexes.splice(i, 1);
}

// Column defaults from the migrations (the live schema leaves out defaults of JSON and list columns).
const migDefaults = new Map(); // "table.col" -> default text
const DEF = /\bdefault\s+('(?:[^']|'')*'(?:::[a-z_\[\]]+)?|[a-z_]+\([^)]*\)(?:::[a-z_\[\]]+)?|-?[\d.]+|true|false)/i;
{
  // create table blocks, line by line
  let current = null;
  for (const line of sql.split('\n')) {
    const open = /create table (?:if not exists )?(?:public\.)?([a-z_][a-z0-9_]*)\s*\(/i.exec(line);
    if (open) {
      current = open[1];
      continue;
    }
    if (current && /^\s*\)\s*;/.test(line)) {
      current = null;
      continue;
    }
    if (!current) continue;
    const col = /^\s*([a-z_][a-z0-9_]*)\s+[a-z]/i.exec(line);
    const d = DEF.exec(line);
    if (col && d && !/^(constraint|primary|unique|check|foreign)$/i.test(col[1])) migDefaults.set(`${current}.${col[1]}`, d[1]);
  }
  // alter table statements, each "add column" in them
  for (const m of sql.matchAll(/alter table (?:if exists )?(?:public\.)?([a-z_][a-z0-9_]*)([^;]*);/gi)) {
    for (const part of m[2].split(/,\s*(?=add column)/i)) {
      const c = /add column (?:if not exists )?([a-z_][a-z0-9_]*)\s/i.exec(part);
      const d = DEF.exec(part);
      if (c && d) migDefaults.set(`${m[1]}.${c[1]}`, d[1]);
    }
  }
}
/** A Postgres default for a JSON or list column, as JSON text for SQLite. */
function jsonDefault(raw, kind) {
  const v = String(raw).replace(/::[a-z_\[\]]+$/i, '').replace(/^'|'$/g, '').replace(/''/g, "'");
  if (kind === 'array') {
    if (/^\{.*\}$/.test(v)) return JSON.stringify(v === '{}' ? [] : v.slice(1, -1).split(',').map((x) => x.trim().replace(/^"|"$/g, '')));
    if (/^array\[\]/i.test(v)) return '[]';
  }
  try {
    return JSON.stringify(JSON.parse(v));
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- tables from the live schema
const sqliteType = (p) => {
  const f = p.format ?? '';
  if (p.type === 'boolean' || f === 'boolean') return { sql: 'INTEGER', kind: 'bool' };
  if (p.type === 'integer' || /^(integer|bigint|smallint)$/.test(f)) return { sql: 'INTEGER', kind: 'int' };
  if (p.type === 'number' || /^(numeric|double precision|real)$/.test(f)) return { sql: 'REAL', kind: 'num' };
  if (/^jsonb?$/.test(f)) return { sql: 'TEXT', kind: 'json' };
  if (p.type === 'array' || f.endsWith('[]')) return { sql: 'TEXT', kind: 'array' };
  if (f === 'tsvector') return { sql: 'TEXT', kind: 'tsvector' };
  if (/timestamp|date|time/.test(f)) return { sql: 'TEXT', kind: f.startsWith('date') ? 'date' : 'time' };
  return { sql: 'TEXT', kind: 'text' };
};
const sqliteDefault = (d, kind) => {
  if (d === undefined || d === null) return null;
  const s = String(d);
  if (/gen_random_uuid|uuid_generate/i.test(s)) return null; // the client fills ids (SQLite has no uuid())
  if (/now\(\)|current_timestamp/i.test(s)) return null; // the client fills times in the same ISO format as before
  if (kind === 'bool') return s === 'true' ? '1' : '0';
  if (d && typeof d === 'object' && '__json' in d) return `'${d.__json.replace(/'/g, "''")}'`;
  if (kind === 'json' || kind === 'array') return `'${JSON.stringify(typeof d === 'string' ? JSON.parse(s.replace(/^'|'(::[a-z\[\]]+)?$/g, '') || 'null') : d).replace(/'/g, "''")}'`;
  if (typeof d === 'number') return String(d);
  if (/^-?\d+(\.\d+)?$/.test(s)) return s;
  return `'${s.replace(/'/g, "''")}'`;
};

const meta = { tables: {} };
const out = ['-- Generated by scripts/cloudflare/gen-schema.mjs. Do not edit by hand.', 'PRAGMA foreign_keys = OFF;', ''];
for (const [t, def] of Object.entries(defs).sort()) {
  const required = new Set(def.required ?? []);
  const cols = [];
  const pk = [];
  const fks = {};
  const colMeta = {};
  for (const [c, p] of Object.entries(def.properties ?? {})) {
    const ty = sqliteType(p);
    const desc = p.description ?? '';
    if (/<pk\/>/.test(desc)) pk.push(c);
    const fk = /<fk table='([a-z_][a-z0-9_]*)' column='([a-z_][a-z0-9_]*)'\/>/.exec(desc);
    if (fk) fks[c] = { table: fk[1], column: fk[2] };
    let dflt = p.default;
    // JSON and list defaults come from the migrations.
    if ((ty.kind === 'json' || ty.kind === 'array') && (dflt === undefined || dflt === null) && migDefaults.has(`${t}.${c}`)) {
      const j = jsonDefault(migDefaults.get(`${t}.${c}`), ty.kind);
      if (j !== null) dflt = { __json: j };
    }
    // jsonb/array defaults arrive as strings like '{}' or '[]'
    if ((ty.kind === 'json' || ty.kind === 'array') && typeof dflt === 'string') dflt = dflt === '{}' && ty.kind === 'array' ? [] : dflt;
    const d = (() => {
      try {
        return sqliteDefault(dflt, ty.kind);
      } catch {
        return null;
      }
    })();
    const autoId = /gen_random_uuid|uuid_generate/i.test(String(p.default ?? ''));
    const autoNow = /now\(\)|current_timestamp/i.test(String(p.default ?? ''));
    colMeta[c] = { kind: ty.kind, ...(autoId ? { autoId: true } : {}), ...(autoNow ? { autoNow: true } : {}), ...(p.enum ? { enum: p.enum } : {}) };
    cols.push(`  "${c}" ${ty.sql}${required.has(c) && !autoId && !autoNow && d === null ? ' NOT NULL' : ''}${d !== null ? ` DEFAULT ${d}` : ''}`);
  }
  if (pk.length) cols.push(`  PRIMARY KEY (${pk.map((c) => `"${c}"`).join(', ')})`);
  for (const [key, where] of uniques.get(t) ?? new Map()) {
    const u = key.split(',');
    if (u.every((c) => colMeta[c]) && u.join(',') !== pk.join(',') && !where) cols.push(`  UNIQUE (${u.map((c) => `"${c}"`).join(', ')})`);
  }
  out.push(`CREATE TABLE IF NOT EXISTS "${t}" (\n${cols.join(',\n')}\n);`);
  meta.tables[t] = { pk, columns: colMeta, fks, uniques: [...(uniques.get(t)?.keys() ?? [])].filter((k) => k.split(',').every((c) => colMeta[c])) };
}
// Index columns per table (the client orders joined rows the way Postgres reads them through an index).
for (const ix of indexes) {
  const t = meta.tables[ix.table];
  if (t && !ix.where && ix.cols.every((c) => t.columns[c])) (t.indexes ??= []).push(ix.cols);
}
for (const [t, m] of Object.entries(meta.tables)) for (const u of m.uniques) (m.indexes ??= []).push(u.split(','));
out.push('');
for (const ix of indexes) {
  if (!meta.tables[ix.table] || !ix.cols.every((c) => meta.tables[ix.table].columns[c.replace(/^(lower|upper)\(|\)$/gi, '')])) continue;
  const where = ix.where.replace(/::[a-z_]+(\[\])?/gi, '').replace(/\bin \(([^)]*)\)/gi, 'IN ($1)');
  out.push(`CREATE ${ix.unique ? 'UNIQUE ' : ''}INDEX IF NOT EXISTS "${ix.name}" ON "${ix.table}" (${ix.cols.map((c) => (/^(lower|upper)\(/i.test(c) ? c : `"${c}"`)).join(', ')})${where ? ` ${where}` : ''};`);
}

fs.mkdirSync(path.join(REPO, 'packages', 'd1'), { recursive: true });
fs.writeFileSync(path.join(REPO, 'packages', 'd1', 'schema.sql'), out.join('\n') + '\n');
fs.mkdirSync(path.join(REPO, 'apps', 'web', 'src', 'lib', 'db'), { recursive: true });
fs.writeFileSync(path.join(REPO, 'apps', 'web', 'src', 'lib', 'db', 'schema.json'), JSON.stringify(meta, null, 1));
const n = Object.keys(meta.tables).length;
const fk = Object.values(meta.tables).reduce((a, t) => a + Object.keys(t.fks).length, 0);
console.log(`tables ${n}, relationships ${fk}, unique rules ${[...uniques.values()].reduce((a, m) => a + m.size, 0)}, indexes ${indexes.length}`);
