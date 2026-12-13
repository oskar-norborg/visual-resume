// Checks data/site-data.json before you publish. Run: node tools/check-data.mjs
// No dependencies. Exits with code 1 if anything is wrong.
import { readFileSync } from 'node:fs';

const raw = readFileSync(new URL('../data/site-data.json', import.meta.url), 'utf8');
const d = JSON.parse(raw);
const errors = [];
const warn = [];
const err = (m) => errors.push(m);

const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
const ym = (s) => { const [y, m] = s.split('-').map(Number); return y * 12 + m - 1; };

// Visible strings: everything except keys that start with "_".
function visibleStrings(node, path = '') {
  const out = [];
  if (typeof node === 'string') out.push([path, node]);
  else if (Array.isArray(node)) node.forEach((v, i) => out.push(...visibleStrings(v, `${path}[${i}]`)));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith('_')) continue;
      out.push(...visibleStrings(v, path ? `${path}.${k}` : k));
    }
  }
  return out;
}

// 1. Dates
const places = new Set(d.places.map((p) => p.id));
for (const t of d.timeline) {
  if (t.start && !YM.test(t.start)) err(`timeline ${t.id}: bad start "${t.start}"`);
  if (t.end && !YM.test(t.end)) err(`timeline ${t.id}: bad end "${t.end}"`);
  if (t.start && t.end && ym(t.end) < ym(t.start)) err(`timeline ${t.id}: ends before it starts`);
  if (t.place && !places.has(t.place)) err(`timeline ${t.id}: unknown place "${t.place}"`);
  if (!['education', 'work', 'project'].includes(t.type)) err(`timeline ${t.id}: unknown type "${t.type}"`);
}
for (const r of d.residences) {
  if (!places.has(r.place)) err(`residence: unknown place "${r.place}"`);
  if (!YM.test(r.start)) err(`residence ${r.place}: bad start`);
}

// 2. Skill network links
if (d.skill_network) {
  const skills = new Set(d.skill_network.groups.flatMap((g) => g.skills));
  const used = new Set();
  for (const s of d.skill_network.sources) {
    for (const k of s.skills) { if (!skills.has(k)) err(`network source ${s.id}: unknown skill "${k}"`); used.add(k); }
  }
  for (const k of skills) if (!used.has(k)) warn.push(`network skill "${k}" has no links`);
}

// 3. House rules for anything shown on the page
const banned = [
  [/—/, 'em dash (use a colon, comma or full stop)'],
  [/\b(leveraged|spearheaded|cutting-edge|synergy)\b/i, 'buzzword'],
  [/\bSIE\b/, 'SIE (kept off the site)'],
];
for (const [path, text] of visibleStrings(d)) {
  for (const [re, why] of banned) if (re.test(text)) err(`${path}: ${why}: "${text.slice(0, 80)}"`);
}

// 4. NDA: the analyst role must keep its approved org wording
const ra = d.timeline.find((t) => t.id === 'research-analyst');
if (ra && ra.org !== 'Private Client (Attorney and Investor)') err('research-analyst: org wording changed (NDA)');

for (const w of warn) console.log('warn: ' + w);
if (errors.length) {
  for (const e of errors) console.log('ERROR: ' + e);
  console.log(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log(`OK: ${d.timeline.length} timeline items, ${d.skill_network?.sources.length ?? 0} network sources, no rule broken.`);

// 5. No internal notes in the public data file
const internal = [];
(function scan(n, path) {
  if (Array.isArray(n)) n.forEach((v, i) => scan(v, `${path}[${i}]`));
  else if (n && typeof n === 'object') for (const [k, v] of Object.entries(n)) {
    if (k.startsWith('_') || (typeof v === 'boolean' && k !== 'one_day')) internal.push(`${path}.${k}`);
    scan(v, `${path}.${k}`);
  }
})(d, 'data');
if (internal.length) { console.log('ERROR: internal fields in public data: ' + internal.join(', ')); process.exit(1); }
