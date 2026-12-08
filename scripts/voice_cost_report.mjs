// Voice tutoring cost per learner-hour, by component, from session_usage_log.
//   node scripts/voice_cost_report.mjs            -> docs/voice-cost-report.md (measured section)
// Sessions that ran with any voice saving switched on carry a 'settings' row (apps/agent/src/cost-tracking.ts),
// so "before" and "after" are both measured from real classes once classes have run with the savings on.
// Prices: apps/web/src/lib/voiceCost.ts (shared with Admin → Voice). Needs Node 22.6+ (TypeScript stripping).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'apps/web/package.json'));
const { createClient } = require('@supabase/supabase-js');
const { PRICES, summarise, sessionSettings } = await import(pathToFileURL(path.join(root, 'apps/web/src/lib/voiceCost.ts')).href);

const env = Object.fromEntries(
  fs.readFileSync(path.join(root, 'apps/web/.env.local'), 'utf8').split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => {
    const i = l.indexOf('=');
    return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, '')];
  }),
);
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL.trim(), env.SUPABASE_SERVICE_ROLE_KEY);
const { data: rows, error } = await db.from('session_usage_log').select('session_id, usage_type, provider, model, input_tokens, output_tokens, characters_count, audio_duration_ms, created_at').order('created_at');
if (error) throw error;

const flags = sessionSettings(rows);
const groups = [['Before (old settings)', rows.filter((r) => !flags.get(r.session_id))]];
for (const label of new Set(flags.values())) groups.push([`After: ${label}`, rows.filter((r) => flags.get(r.session_id) === label)]);

const $ = (n) => `$${n.toFixed(3)}`;
const pct = (a, t) => `${Math.round((100 * a) / (t || 1))}%`;
const lines = [
  `## Measured (${new Date().toISOString().slice(0, 10)}, ${rows.length} usage rows, ${new Set(rows.map((r) => r.session_id)).size} sessions, first ${rows[0]?.created_at.slice(0, 10)})`,
  '',
  'Cost per hour of live tutoring (one tutor in one class), repriced at the list prices in `apps/web/src/lib/voiceCost.ts`.',
  'Most logged sessions had one learner, so this is also the cost per learner-hour; a class of n learners divides it by n.',
  '',
  '| Group | Sessions | Hours | LiveKit | Speech to text | Text to speech | Language model | **Total / hour** |',
  '|---|---|---|---|---|---|---|---|',
];
for (const [label, rs] of groups) {
  const s = summarise(rs);
  const p = s.perHour;
  lines.push(`| ${label} | ${s.sessions} | ${s.hours.toFixed(2)} | ${$(p.livekit)} (${pct(p.livekit, p.total)}) | ${$(p.stt)} (${pct(p.stt, p.total)}) | ${$(p.tts)} (${pct(p.tts, p.total)}) | ${$(p.llm)} (${pct(p.llm, p.total)}) | **${$(p.total)}** |`);
}
lines.push('', '| Group | STT minutes / hour | TTS characters / hour | LLM tokens in / hour | LLM tokens out / hour | Characters replayed from saved audio / hour |', '|---|---|---|---|---|---|');
for (const [label, rs] of groups) {
  const u = summarise(rs).usagePerHour;
  lines.push(`| ${label} | ${u.sttMinutes.toFixed(1)} | ${Math.round(u.ttsChars).toLocaleString('en')} | ${Math.round(u.tokensIn).toLocaleString('en')} | ${Math.round(u.tokensOut).toLocaleString('en')} | ${Math.round(u.cachedChars).toLocaleString('en')} |`);
}
lines.push('', `Prices used: LiveKit $${PRICES.agentPerMin}/agent-minute; STT ${JSON.stringify(PRICES.stt)} $/min; TTS ${JSON.stringify(PRICES.ttsPer1k)} $/1k chars; LLM ${JSON.stringify(PRICES.llmPerM)} $/M tokens (in, out).`);

const report = path.join(root, 'docs/voice-cost-report.md');
const START = '<!-- measured:start -->';
const END = '<!-- measured:end -->';
const old = fs.existsSync(report) ? fs.readFileSync(report, 'utf8') : `# Voice tutoring cost report\n\n${START}\n${END}\n`;
const out = old.includes(START) ? old.replace(new RegExp(`${START}[\\s\\S]*${END}`), `${START}\n${lines.join('\n')}\n${END}`) : `${old}\n${START}\n${lines.join('\n')}\n${END}\n`;
fs.writeFileSync(report, out);
console.log(lines.join('\n'));
