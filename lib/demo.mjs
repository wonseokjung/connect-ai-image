// demo: no AI model runs here. The pictures in examples/gallery were drawn earlier with the comfy engine
// (each one says its model, machine, seconds and seed in provenance.json) and are replayed. What runs now, for real:
// platform sizes, the checks, the guard, the contact sheet, the report and the hand-off.
import fs from 'node:fs';
import path from 'node:path';
import {KIT} from './name.mjs';
import {loadPlatforms, pick} from './platforms.mjs';
import {loadStyle} from './prompts.mjs';
import {draw} from './jobs.mjs';
import {guardPrompt} from './guard.mjs';

export const GUARD_EXAMPLES = [
  'a ceramic coffee cup on a wooden table, morning window light',
  'a photo of a famous actor holding our product',
  'a screenshot of our app showing 10,000 sales today',
  'a poster that says "50% OFF TODAY"',
  'a cozy bakery window with a hand-painted sign in the style of Starbucks',
];

export async function demo({outDir, log = console.log}) {
  const g = path.join(KIT, 'examples', 'gallery', 'lab-desk');
  const P = JSON.parse(fs.readFileSync(path.join(g, 'provenance.json'), 'utf8'));
  const replay = {};
  for (const [shape, p] of Object.entries(P.pictures)) replay[`${P.id}__${shape}`] = {...p, file: path.join(g, p.file)};
  fs.mkdirSync(outDir, {recursive: true});

  log('  1. The guard, before anything is drawn');
  const rows = [];
  for (const ex of GUARD_EXAMPLES) {
    const r = guardPrompt(ex);
    const worst = r.findings.find((f) => f.level === 'block') || r.findings[0];
    const mark = !r.ok ? 'STOP' : worst ? 'look' : 'ok  ';
    log(`     ${mark}  ${ex}`);
    if (worst) log(`           ${worst.message}`);
    rows.push(`| ${mark.trim()} | ${ex.replace(/\|/g, '/')} | ${worst ? worst.message.replace(/\|/g, '/') : ''} |`);
  }
  fs.writeFileSync(path.join(outDir, 'guard.md'), ['# The guard, on five prompts', '', '| result | prompt | why |', '|---|---|---|', ...rows, ''].join('\n'));
  log('');
  log('  2. One sentence, every size (replayed pictures, the sizes and checks run now)');
  return draw({subject: P.subject, id: P.id, platforms: pick(loadPlatforms(), 'all'), style: loadStyle(P.style), engine: 'replay', replay, outDir, log, title: 'Demo: one sentence, every size'});
}
