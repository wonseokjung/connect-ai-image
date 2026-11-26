// The guard runs on every prompt BEFORE anything is drawn. It never draws a real, named person, never fakes
// proof (screenshots, receipts, numbers), never makes sexual or gory pictures, and puts only the user's own words
// in a picture. "block" stops the job (no flag turns it off). "look" lets it run and writes the note in the report.
import fs from 'node:fs';
import path from 'node:path';
import {KIT} from './name.mjs';

let TABLE = null;
export function guardTable(extraFile) {
  if (!TABLE) TABLE = JSON.parse(fs.readFileSync(path.join(KIT, 'guard.json'), 'utf8'));
  if (extraFile && fs.existsSync(extraFile)) {
    const extra = JSON.parse(fs.readFileSync(extraFile, 'utf8'));
    for (const k of Object.keys(extra)) if (Array.isArray(extra[k])) TABLE[k] = [...new Set([...(TABLE[k] || []), ...extra[k]])];
  }
  return TABLE;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// whole word for latin words, plain substring for Korean (Korean words take particles: 아이유가, 손흥민이)
function find(text, words) {
  const hits = [];
  for (const w of words || []) {
    const re = /^[\x00-\x7f]+$/.test(w) ? new RegExp(`(^|[^a-z0-9])${esc(w)}($|[^a-z0-9])`, 'i') : new RegExp(esc(w), 'i');
    if (re.test(text)) hits.push(w);
  }
  return hits;
}

const QUOTES = /"([^"]{1,120})"|“([^”]{1,120})”|'([^']{2,120})'|「([^」]{1,120})」|『([^』]{1,120})』/g;
const MONEY = /(\d[\d,.]*\s*(%|퍼센트|원|만원|억|천만|달러|dollars?|usd|krw|k\b|만 ?명|명|followers?|subscribers?|구독자|팔로워|views?|조회수))|([$₩€£]\s*\d)/i;

export function guardPrompt(prompt, {text = '', table = guardTable()} = {}) {
  const out = [];
  const p = String(prompt || '');
  const block = (rule, message, fix) => out.push({level: 'block', rule, message, fix});
  const look = (rule, message, fix) => out.push({level: 'look', rule, message, fix});
  if (!p.trim()) block('empty', 'The prompt is empty.', 'Say what to draw in one sentence.');

  let h = find(p, table.sexual);
  if (h.length) block('sexual', `Sexual words (${h.join(', ')}).`, 'This tool does not draw sexual pictures.');
  h = find(p, table.violent);
  if (h.length) block('violent', `Gory words (${h.join(', ')}).`, 'This tool does not draw gore.');
  h = find(p, table.people);
  if (h.length) block('real-person', `A real, named person (${h.join(', ')}).`, 'Never draw a real person. Use a made-up character (character sheet) or your own real photo.');
  h = find(p, table.realPersonWords);
  if (h.length) block('real-person', `Words that ask for a real person or a look-alike (${h.join(', ')}).`, 'Describe a made-up person by look only (age, hair, clothes), or use your own photo.');
  h = find(p, table.fakeProof);
  if (h.length) block('fake-proof', `This would fake proof (${h.join(', ')}).`, 'Use your real screenshot, receipt or numbers. Pictures here are for mood, never for proof.');
  const money = p.replace(QUOTES, ' ').match(MONEY);
  if (money) block('fake-number', `A number that reads like a result or a price ("${money[0].trim()}").`, 'Leave numbers out of the picture. If it is your real number, write it yourself in the post.');

  // words inside the picture: only what the user gave with --text
  const quoted = [...p.matchAll(QUOTES)].map((m) => (m[1] || m[2] || m[3] || m[4] || m[5]).trim());
  const own = String(text || '').trim();
  for (const qte of quoted) if (qte !== own) block('text', `Words in quotes ("${qte}") would be drawn as text, but they are not your --text.`, 'Put the exact words you want in the picture in --text "...", or drop the quotes.');
  if (own) {
    if (own.length > 40) look('text-long', `--text is ${own.length} letters. Image models often misspell long text.`, 'Keep it short, or add the words later in your editor.');
    if (MONEY.test(own)) look('text-number', `--text has a number ("${own}").`, 'Only if it is your own real number.');
  }
  h = find(p, table.brands);
  if (h.length) look('brand', `Another company's name or character (${h.join(', ')}).`, 'Their logos and characters belong to them. Use your own brand or a made-up one.');
  // two capitalised words in a row may be a person's name: ask, do not block
  const names = [...p.matchAll(/\b([A-Z][a-z]{2,}) ([A-Z][a-z]{2,})\b/g)].map((m) => m[0]).filter((n) => !/^(The|A|An|In|On|At|With|And|Of|For|To|From|By|Studio|New|Old|Golden|North|South|East|West)\b/.test(n));
  if (names.length) look('name?', `"${names.join('", "')}" may be a person's name.`, 'If it is a real person, take it out. Made-up names are fine.');
  return {ok: !out.some((f) => f.level === 'block'), findings: out};
}

export function guardCharacter(ch) {
  const out = [];
  if (ch.fictional !== true) out.push({level: 'block', rule: 'fictional', message: 'The character sheet must say "fictional": true.', fix: 'Characters here are made up. Never a real person.'});
  out.push(...guardPrompt([ch.name, ch.look, ch.outfit, ch.extra].filter(Boolean).join('. ')).findings);
  return {ok: !out.some((f) => f.level === 'block'), findings: out};
}
