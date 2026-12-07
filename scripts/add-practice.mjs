// Add practice questions to lessons' :::quiz blocks (content/courses/**/lesson.md).
// Usage: node scripts/add-practice.mjs file.json   where the JSON is
//   { "web-w01-l01": [ { "q": "...", "options": ["...", "..."], "answer": "...", "why": "..." } ] }
// Checks: the lesson exists, the answer is one of the options, the question is new.
// Questions are added at the end of the lesson's own :::quiz block, so each lesson gives more practice.
// Then reload the course: node scripts/load-content.mjs --apply
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const add = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (f.isDirectory()) walk(path.join(d, f.name));
    else if (f.name === 'lesson.md') files.push(path.join(d, f.name));
  }
})(path.join(root, 'content/courses'));
const byId = new Map(files.map((f) => [/^id:\s*["']?([\w-]+)/m.exec(fs.readFileSync(f, 'utf8'))?.[1], f]));
const y = (s) => JSON.stringify(String(s));
let added = 0;
const problems = [];
for (const [id, qs] of Object.entries(add)) {
  const file = byId.get(id);
  if (!file) {
    problems.push(`${id}: no such lesson`);
    continue;
  }
  let md = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const lines = [];
  for (const q of qs) {
    if (!q.options?.includes(q.answer)) {
      problems.push(`${id}: answer not in options: ${q.q}`);
      continue;
    }
    if (new Set(q.options).size !== q.options.length) {
      problems.push(`${id}: repeated option: ${q.q}`);
      continue;
    }
    if (md.includes(`q: ${y(q.q)}`) || md.includes(`q: ${q.q}\n`)) continue;
    lines.push(`- q: ${y(q.q)}\n  options: [${q.options.map(y).join(', ')}]\n  answer: ${y(q.answer)}\n  why: ${y(q.why)}`);
  }
  if (!lines.length) continue;
  const start = md.indexOf('\n:::quiz\n');
  if (start < 0) {
    problems.push(`${id}: has no :::quiz block, skipped`);
    continue;
  }
  const end = md.indexOf('\n:::\n', start + 8);
  md = `${md.slice(0, end)}\n${lines.join('\n')}${md.slice(end)}`;
  fs.writeFileSync(file, md);
  added += lines.length;
}
console.log(`added ${added} questions`);
if (problems.length) console.log(problems.join('\n'));
