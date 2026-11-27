// The pipeline. jobs -> guard -> one drawing per (job, shape) -> every platform size -> checks -> sheet, report, hand-off.
// A run folder keeps a ledger (results.json): run the same command again and finished drawings are reused,
// pictures your agent saved are picked up, and only what is missing is drawn.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import {VERSION} from './name.mjs';
import {workSize} from './platforms.mjs';
import {guardPrompt} from './guard.mjs';
import {info, fit, write} from './img.mjs';
import {checkOne, nearDuplicates, paletteDrift, LIMITS} from './checks.mjs';
import {licenseFor} from './models.mjs';

const h8 = (x) => crypto.createHash('sha1').update(String(x)).digest('hex').slice(0, 8);
// what makes a drawing: a saved drawing is reused only when all of this is the same
const fileSig = (f) => { try { const st = fs.statSync(f); return `${path.basename(f)}:${st.size}:${Math.round(st.mtimeMs)}`; } catch { return `${f}:missing`; } };
const fingerprint = (job, {engine, model, seed, steps, site}) => h8(JSON.stringify({p: job.prompt, e: engine === 'replay' ? 'replay' : engine, m: model || null, s: job.seed ?? seed ?? null, st: steps || null, site: engine === 'ego' ? site : null, refs: (job.refs || []).map(fileSig), src: job.source ? fileSig(job.source) : null}));
const egoFile = (outDir, key, prompt) => path.join(outDir, '_ego', `${key}_${h8(prompt)}.png`);
import {contactSheet} from './sheet.mjs';
import {writeReport} from './report.mjs';
import * as comfy from './engines/comfy.mjs';
import * as agent from './engines/agent.mjs';
import * as ego from './engines/ego.mjs';

export const ENGINES = ['comfy', 'agent', 'ego', 'replay'];
const seedOf = (s) => parseInt(crypto.createHash('md5').update(s).digest('hex').slice(0, 8), 16) % 2147483647;

export function ledger(outDir) {
  const f = path.join(outDir, 'results.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {tool: 'connect-ai-image', version: VERSION, drawings: {}, outputs: {}, blocked: {}};
}

// job: {id, subject, prompt, guardText, text, platforms:[platform objects], refs:[files], kind, seed?, keepCentre?}
export async function runJobs({jobs, engine: asked = 'comfy', outDir, style = null, comfyUrl, seed = null, steps, model, site = 'gemini', log = console.log, replay = null, title = ''}) {
  // "browser" is the same engine as "ego": the sites you are signed in to, in CONNECT AI Browser (or Ego Lite)
  const engine = asked === 'browser' ? 'ego' : asked;
  if (!ENGINES.includes(engine)) throw new Error(`engine "${engine}": use comfy (your ComfyUI, 0 won), agent (your coding agent's image tool) or browser (sites you are signed in to, in CONNECT AI Browser or Ego Lite).`);
  fs.mkdirSync(outDir, {recursive: true});
  const L = ledger(outDir);
  let egoRun = null;
  if (engine === 'ego') {
    // one task space for the whole run: ask the site for every missing drawing first
    const want = [];
    for (const job of jobs) {
      if (job.source || !guardPrompt(job.guardText ?? job.subject, {text: job.text}).ok) continue;
      if (job.refs?.length) throw new Error('the ego engine draws from text only for now. Characters, restyle and extend: use comfy.');
      for (const shape of [...new Set(job.platforms.map((p) => p.shape))]) {
        const key = `${job.id}__${shape.replace(/[:.]/g, '-')}`;
        const d = L.drawings[key];
        if (d && d.fp === fingerprint(job, {engine, model, seed, steps, site}) && fs.existsSync(path.join(outDir, d.file))) continue;
        if (!fs.existsSync(egoFile(outDir, key, job.prompt))) want.push({key, file: path.basename(egoFile(outDir, key, job.prompt), '.png'), prompt: job.prompt, shape});
      }
    }
    if (want.length) {
      egoRun = await ego.batch({site, items: want, outDir, log});
      L.ego = [...(L.ego || []), {when: new Date().toISOString(), site, browser: egoRun.browser, space: egoRun.space, handedOff: egoRun.handedOff, results: egoRun.results.map((r) => ({key: r.key, status: r.status, chat: r.chat, host: r.host, seconds: r.seconds, error: r.error, said: r.said}))}];
      if (egoRun.handedOff) log(`  STOP  you are signed out of ${egoRun.label}. ${egoRun.browser} shows its page now: sign in there yourself, then run the same command again.`);
    }
  }
  L.title = title || L.title || path.basename(outDir);
  const pending = [];
  for (const job of jobs) {
    const g = guardPrompt(job.guardText ?? job.subject, {text: job.text});
    if (!g.ok) {
      L.blocked[job.id] = {subject: job.subject, findings: g.findings};
      log(`  STOP  ${job.id}: ${g.findings.filter((f) => f.level === 'block').map((f) => f.message + ' ' + f.fix).join(' ')}`);
      continue;
    }
    delete L.blocked[job.id];
    const shapes = [...new Set(job.platforms.map((p) => p.shape))];
    for (const shape of shapes) {
      const key = `${job.id}__${shape.replace(/[:.]/g, '-')}`;
      const {w, h} = job.size || workSize(shape);
      const sd = job.seed != null ? job.seed : seed != null ? Number(seed) + seedOf(key) % 1000 : seedOf(key + job.prompt);
      const masterFile = path.join(outDir, 'drawings', `${key}.png`);
      let d = L.drawings[key];
      const bad = d?.findings?.some((f) => f.level === 'fail');
      const fp = fingerprint(job, {engine, model, seed, steps, site});
      if (d && d.fp === fp && fs.existsSync(masterFile) && !bad) { /* reuse */ }
      else {
        let r;
        if (job.source) {
          // not a drawing: your own picture, only cropped or padded in code (resize without --extend)
          fs.mkdirSync(path.dirname(masterFile), {recursive: true});
          await sharp(job.source).rotate().png().toFile(masterFile);
          r = {seconds: null, model: null, seed: null, madeBy: 'code'};
        } else if (engine === 'replay') {
          const src = replay?.[key] || replay?.[job.id];
          if (!src) throw new Error(`replay: no saved picture for ${key}`);
          fs.mkdirSync(path.dirname(masterFile), {recursive: true});
          fs.copyFileSync(src.file, masterFile);
          r = {seconds: src.seconds, model: src.model, steps: src.steps, seed: src.seed, madeBy: src.engine, madeOn: src.machine, madeAt: src.date};
        } else if (engine === 'ego') {
          const f = egoFile(outDir, key, job.prompt);
          if (!fs.existsSync(f)) { pending.push({tag: key, site, waiting: 'ego'}); log(`  wait  ${key}: not made on ${site} (see report)`); continue; }
          fs.mkdirSync(path.dirname(masterFile), {recursive: true});
          await sharp(f).rotate().png().toFile(masterFile);
          const er = (egoRun?.results || []).find((x) => x.key === key) || {};
          r = {seconds: er.seconds ?? null, model: `${ego.SITES[site].label} (${site})`, seed: null, madeBy: 'ego', site, chat: er.chat || null};
        } else if (engine === 'agent') {
          const a = agent.generate({prompt: job.prompt, w, h, refs: job.refs || [], outDir, tag: key});
          if (a.pending) { pending.push(a.pending); log(`  wait  ${key}: for your agent (${a.pending.save_as})`); continue; }
          fs.mkdirSync(path.dirname(masterFile), {recursive: true});
          await sharp(a.file).rotate().png().toFile(masterFile);
          r = {seconds: null, model: null, seed: null, madeBy: 'agent'};
        } else {
          const s0 = bad ? d.seed + 7 : sd;
          log(`  draw  ${key}  ${w}x${h}  seed ${s0} ...`);
          r = await comfy.generate({prompt: job.prompt, w, h, seed: s0, refs: job.refs || [], url: comfyUrl, tag: key, steps, model, paint: job.paint});
          let inf = await probe(r.buf);
          if (checkOne(inf).some((f) => f.level === 'fail')) {
            log(`        blank or black picture, one more seed`);
            r = await comfy.generate({prompt: job.prompt, w, h, seed: s0 + 1, refs: job.refs || [], url: comfyUrl, tag: key, steps, model, paint: job.paint});
          }
          fs.mkdirSync(path.dirname(masterFile), {recursive: true});
          fs.writeFileSync(masterFile, r.buf);
          r.madeBy = 'comfy';
          // the exact workflow, to open in ComfyUI (Workflow > Open, API format) or run again
          fs.mkdirSync(path.join(outDir, 'workflows'), {recursive: true});
          fs.writeFileSync(path.join(outDir, 'workflows', `${key}.json`), JSON.stringify(r.graph, null, 2) + '\n');
          log(`        ${r.seconds.toFixed(1)} s`);
        }
        if (job.keepCentre) await job.keepCentre(masterFile);
        const extra = job.postCheck ? await job.postCheck(masterFile) : [];
        const lic = r.madeBy === 'code' ? {license: 'your own picture', commercial: 'yours'} : r.madeBy === 'ego' ? {license: `${ego.SITES[site].label} terms`, commercial: `read ${ego.SITES[site].terms}`} : licenseFor(r.madeBy === 'agent' ? 'agent' : 'comfy', r.model);
        d = L.drawings[key] = {job: job.id, kind: job.kind || 'draw', subject: job.subject, prompt: job.prompt, text: job.text || '', shape, w, h, seed: r.seed ?? sd, steps: r.steps || null, family: r.family || null, engine: r.madeBy === 'code' ? 'code (no AI)' : engine === 'replay' ? `replay of ${r.madeBy}` : r.madeBy, ai: r.madeBy !== 'code', model: r.model || null, license: lic.license, commercial: lic.commercial, seconds: r.seconds ?? null, madeOn: r.madeOn || null, madeAt: r.madeAt || new Date().toISOString(), refs: (job.refs || []).map((f) => path.basename(f)), file: path.relative(outDir, masterFile), style: style?.name || null, extra, site: r.site || null, chat: r.chat || null, fp};
      }
      // every platform with this shape, from the same drawing
      for (const p of job.platforms.filter((x) => x.shape === shape)) {
        const out = path.join(outDir, p.key, `${job.id}.jpg`);
        const note = d.ai === false ? `Resized in code by connect-ai-image (no AI). ${p.label} ${p.w}x${p.h}.` : `AI-generated (${d.engine}${d.model ? ', ' + d.model : ''}) with connect-ai-image. ${p.label} ${p.w}x${p.h}.`;
        await write(await fit(masterFile, p.w, p.h, {mode: job.fitMode || 'cover'}), out, {note});
        L.outputs[`${job.id}::${p.key}`] = {job: job.id, drawing: key, platform: p.key, label: p.label, w: p.w, h: p.h, verified: !!p.verified, file: path.relative(outDir, out), noText: !!p.noText};
      }
    }
  }
  if (pending.length && engine === 'agent') agent.writeJobs(outDir, pending);
  await checkAll(outDir, L, style);
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(L, null, 2) + '\n');
  const sheet = Object.keys(L.outputs).length ? await contactSheet(outDir, L) : null;
  const report = writeReport(outDir, L, {pending, sheet});
  handoff(outDir, L);
  return {outDir, ledger: L, pending, sheet, report};
}

async function probe(buf) {
  const tmp = path.join(process.env.TMPDIR || '/tmp', `cai-${process.pid}-${Date.now()}.png`);
  fs.writeFileSync(tmp, buf);
  try { return await info(tmp); } finally { fs.rmSync(tmp, {force: true}); }
}

export async function checkAll(outDir, L, style) {
  const drawings = Object.entries(L.drawings);
  for (const [k, d] of drawings) {
    const inf = await info(path.join(outDir, d.file));
    d.findings = [...checkOne(inf), ...(d.extra || [])];
    d.dhash = inf.dhash; d.colors = inf.colors;
    const drift = style ? paletteDrift(inf.colors, style.palette) : null;
    d.drift = drift;
    if (drift != null && drift > LIMITS.drift) d.findings.push({level: 'look', rule: 'style', message: `colours far from the style sheet (${drift}; under ${LIMITS.drift} is close)`});
  }
  for (const pr of nearDuplicates(drawings.map(([k, d]) => ({id: k, group: d.job, dhash: d.dhash})))) {
    L.drawings[pr.b].findings.push({level: 'look', rule: 'near-duplicate', message: `almost the same as ${pr.a} (distance ${pr.distance} of 64)`});
  }
  for (const o of Object.values(L.outputs)) {
    const inf = await info(path.join(outDir, o.file));
    o.findings = checkOne(inf, o);
    o.bytes = inf.bytes;
    const d = L.drawings[o.drawing];
    o.status = o.findings.some((f) => f.level === 'fail') || d?.findings?.some((f) => f.level === 'fail') ? 'fail' : (o.findings.length || d?.findings?.length) ? 'look' : 'ok';
  }
}

// for connect-ai-writer (post pictures) and connect-ai-marketer (posting): a list, never a post
export function handoff(outDir, L) {
  const dir = path.join(outDir, 'handoff');
  fs.mkdirSync(dir, {recursive: true});
  const items = Object.values(L.outputs).filter((o) => o.status !== 'fail').map((o) => {
    const d = L.drawings[o.drawing];
    return {file: o.file, platform: o.platform, w: o.w, h: o.h, alt: d.subject, ai_generated: d.ai !== false, engine: d.engine, model: d.model, license: d.license, status: o.status};
  });
  fs.writeFileSync(path.join(dir, 'images.json'), JSON.stringify({
    from: 'connect-ai-image', made: new Date().toISOString(), posted: false,
    note: 'AI-made pictures (ai_generated: true). Nothing was posted. connect-ai-writer: start <your source> --files <file,...> and use [image: file <name>]. connect-ai-marketer: read this list; post only after the owner says OK, with the platform\'s AI label where it asks for one.',
    images: items,
  }, null, 2) + '\n');
  return dir;
}
