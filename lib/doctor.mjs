// doctor: "당신의 컴퓨터는?" first, then what can draw on it. One line each. Never prints a key or a login.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as comfy from './engines/comfy.mjs';
import {licenseFor} from './models.mjs';
import {agentTable} from './install.mjs';
import {machine, describe} from './machine.mjs';
import {recommend} from './hf.mjs';
import {egoReady, browser, browserReady} from './engines/ego.mjs';
import {INSTALL_CAB} from './browser.mjs';

export const NODE_MIN = [20, 9];
export const nodeOk = (v = process.versions.node) => { const [ma, mi] = v.split('.').map(Number); return ma > NODE_MIN[0] || (ma === NODE_MIN[0] && mi >= NODE_MIN[1]); };

export async function doctor({log = console.log, comfyUrl, bench = false, model} = {}) {
  const row = (ok, what, how = '') => log(`  ${ok === true ? 'ok  ' : ok === 'opt' ? '..  ' : '--  '} ${what}${how ? '   ' + how : ''}`);
  const m = machine();
  log('  당신의 컴퓨터는? / Your computer');
  for (const l of describe(m)) log('       ' + l);
  row(nodeOk(), `Node ${process.versions.node}`, nodeOk() ? '' : 'needs Node 20.9 or newer (https://nodejs.org, the LTS button)');
  let sharpOk = false;
  try { await import('sharp'); sharpOk = true; } catch {}
  row(sharpOk, 'sharp (sizes, checks, contact sheet)');
  log('');
  log('  engine comfy: your own ComfyUI, 0 won, offline');
  const url = comfy.comfyUrl(comfyUrl);
  const up = await comfy.alive(url);
  row(up ? true : 'opt', `ComfyUI at ${url}`, up ? '' : 'not running (or not installed). Start it, or pass --comfy-url. Steps: docs/guide.md');
  let fams = [];
  if (up) {
    const sys = await comfy.system(url);
    if (sys?.system) row(true, `ComfyUI ${sys.system.comfyui_version || ''} · ${sys.devices?.[0]?.type || ''}`);
    fams = (await comfy.models(url)).families;
    for (const f of fams) {
      const main = f.files.unet || f.files.ckpt;
      const lic = main ? licenseFor('comfy', main) : null;
      row(f.ready ? true : 'opt', `${f.label.padEnd(20)} ${f.ready ? Object.values(f.files).join(' + ') : 'not installed'}`, f.ready ? `${lic.license} · ${f.settings.steps} steps${f.refs ? ' · reference pictures' : ''}` : '');
    }
  }
  const have = fams.flatMap((f) => Object.values(f.files).filter(Boolean));
  log('');
  log(`  recommended for this computer (about ${m.budgetGB} GB for drawing):`);
  for (const r of recommend(m, {have})) log(`       ${r.ready ? 'ready' : r.fits ? 'fits ' : 'big  '}  ${r.name.padEnd(40)} ${r.license.padEnd(11)} ${r.ready ? 'on your ComfyUI' : `${r.downloadGB} GB to download`}  ${r.speed}`);
  log(`       more, with reasons and a live Hugging Face search: npx connect-ai-image models`);
  if (bench && up) {
    const ready = fams.filter((f) => f.ready && (!model || f.id === model));
    for (const f of ready) {
      log(`  measuring ${f.label}: one 1024x1024 picture, twice (the first run also loads the model) ...`);
      const times = [];
      for (let i = 0; i < 2; i++) {
        const r = await comfy.generate({prompt: 'a ceramic coffee cup on a wooden table, morning window light, photograph. No text.', w: 1024, h: 1024, seed: 11 + i, url, tag: `doctor_${f.id}`, model: f.id});
        times.push(+r.seconds.toFixed(1));
        log(`        run ${i + 1}: ${r.seconds.toFixed(1)} s (${r.steps} steps)`);
      }
      const dir = path.join(process.env.CONNECT_AI_HOME || path.join(os.homedir(), '.connect-ai'), 'connect-ai-image');
      fs.mkdirSync(dir, {recursive: true});
      const f2 = path.join(dir, 'bench.json');
      const all = fs.existsSync(f2) ? JSON.parse(fs.readFileSync(f2, 'utf8')) : [];
      all.push({when: new Date().toISOString(), machine: m.gpu || m.cpu, ramGB: m.ramGB, family: f.id, model: f.files.unet || f.files.ckpt, size: '1024x1024', seconds: times});
      fs.writeFileSync(f2, JSON.stringify(all, null, 2) + '\n');
    }
  }
  log('');
  log('  engine agent: the image tool inside the coding agent you already pay for');
  const found = agentTable().filter((a) => a.detect.some((p) => fs.existsSync(p)));
  row(found.length ? true : 'opt', found.length ? `agents on this computer: ${found.map((a) => a.label).join(', ')}` : 'no agent folder found', found.length ? 'Antigravity and Codex can draw; others only if they have an image tool' : 'install Antigravity or Codex, or use comfy');
  log('');
  log('  engine browser (ego): image sites you are already signed in to, in CONNECT AI Browser or Ego Lite');
  const use = browser(), cab = browserReady('cab'), ego = egoReady();
  row(cab ? true : 'opt', cab ? `${cab}${use === 'cab' ? ', in use' : ''}` : 'CONNECT AI Browser not found', cab ? 'works as the agent "image", one new space per run. Sites: gemini, chatgpt. You sign in yourself; we never type a password' : `optional: ${INSTALL_CAB}`);
  row(ego ? true : 'opt', ego ? `Ego Lite: ${ego}${use === 'ego' ? ', in use' : ''}` : 'Ego Lite not found', ego ? 'the same sites, when CONNECT AI Browser is not here (or CONNECT_AI_BROWSER=ego)' : 'optional: https://lite.ego.app');
  log('');
  row(true, 'paid image APIs: off', 'nothing here sends your prompts to a paid API');
  return {machine: m, comfy: up, families: fams};
}
