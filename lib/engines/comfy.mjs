// engine "comfy": your own ComfyUI with FLUX.2 [klein] 4B (Apache-2.0), 0 won, offline, as many as you like.
// We talk to ComfyUI over its HTTP API only (POST /upload/image, POST /prompt, GET /history, GET /view) and copy
// none of its code. Built-in nodes only, laid out like ComfyUI's own "Image Edit (Flux.2 Klein 4B)" blueprint.
// Model files are found by name on your ComfyUI (/object_info), or set COMFY_UNET, COMFY_CLIP, COMFY_VAE.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const name = 'comfy';
export const DEFAULT_URL = 'http://127.0.0.1:8188';
export const comfyUrl = (url) => (url || process.env.COMFY_URL || DEFAULT_URL).replace(/\/$/, '');

async function req(url, pathname, {method = 'GET', body, headers, timeout = 60000} = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeout);
  try {
    const r = await fetch(url + pathname, {method, body, headers, signal: ac.signal});
    if (!r.ok) throw new Error(`ComfyUI ${pathname} ${r.status}: ${(await r.text()).slice(0, 1200)}`);
    return r;
  } finally { clearTimeout(t); }
}

export async function alive(url) {
  try { await req(comfyUrl(url), '/system_stats', {timeout: 3000}); return true; } catch { return false; }
}

export async function system(url) {
  try { return await (await req(comfyUrl(url), '/system_stats', {timeout: 3000})).json(); } catch { return null; }
}

// which model families this ComfyUI can run right now (lib/workflows.mjs), from its /object_info
import {available, families, build, validate, FAMILIES} from '../workflows.mjs';

let infoCache = new Map();
export async function objectInfo(url) {
  const u = comfyUrl(url);
  if (!infoCache.has(u)) infoCache.set(u, await (await req(u, '/object_info', {timeout: 30000})).json());
  return infoCache.get(u);
}
export async function models(url) {
  const info = await objectInfo(url);
  return {available: available(info), families: families(available(info))};
}

// model = a family id (flux2, zimage, sdxl) or part of a file name; default: the first ready one, FLUX.2 klein first
export async function choose(url, model = process.env.CONNECT_AI_IMAGE_MODEL) {
  const {families: fams} = await models(url);
  const ready = fams.filter((f) => f.ready);
  if (!ready.length) throw new Error(`ComfyUI at ${comfyUrl(url)} has no image model this kit can run yet. Run: npx connect-ai-image models (it checks your computer and recommends one).`);
  if (!model) return ready[0];
  const hit = ready.find((f) => f.id === model || Object.values(f.files).some((x) => x && x.toLowerCase().includes(String(model).toLowerCase())));
  if (!hit) throw new Error(`--model ${model}: not ready on this ComfyUI. Ready: ${ready.map((f) => `${f.id} (${Object.values(f.files).join(', ')})`).join('; ')}`);
  return hit;
}
export const need = choose;

export async function upload(url, file, as) {
  const fd = new FormData();
  fd.append('image', new Blob([fs.readFileSync(file)]), as);
  fd.append('subfolder', 'connect-ai-image');
  fd.append('type', 'input');
  fd.append('overwrite', 'true');
  const res = await (await req(comfyUrl(url), '/upload/image', {method: 'POST', body: fd})).json();
  return res.subfolder ? `${res.subfolder}/${res.name}` : res.name;
}

export async function run(url, g, {timeout = 1800e3} = {}) {
  url = comfyUrl(url);
  const t0 = Date.now();
  const {prompt_id: id} = await (await req(url, '/prompt', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({prompt: g, client_id: crypto.randomUUID()})})).json();
  let h;
  for (;;) {
    const hist = await (await req(url, `/history/${id}`)).json();
    if (hist[id]) {
      h = hist[id];
      if (h.status?.status_str === 'error') throw new Error('ComfyUI error: ' + JSON.stringify(h.status.messages).slice(0, 1200));
      if (h.status?.completed) break;
    }
    if (Date.now() - t0 > timeout) throw new Error('ComfyUI took too long');
    await new Promise((r) => setTimeout(r, 400));
  }
  const img = h.outputs?.save?.images?.[0];
  if (!img) throw new Error(`ComfyUI finished ${id} but saved no picture. Look at the ComfyUI console.`);
  const q = new URLSearchParams({filename: img.filename, subfolder: img.subfolder, type: img.type});
  const buf = Buffer.from(await (await req(url, '/view?' + q, {timeout: 120000})).arrayBuffer());
  return {buf, seconds: (Date.now() - t0) / 1000, id};
}

// one picture. refs = local files. Returns {buf (PNG), seconds, model, family, steps, seed, graph}
export async function generate({prompt, w, h, seed, refs = [], url, tag, steps, cfg, paint = null, model}) {
  if (!(await alive(url))) throw new Error(`ComfyUI is not answering at ${comfyUrl(url)}. Start ComfyUI, or pass --comfy-url http://127.0.0.1:<port>.`);
  const fam = await choose(url, model);
  if (refs.length && !fam.refs) throw new Error(`${fam.label} draws from text only. Characters, restyle and extend need reference pictures: use FLUX.2 [klein] (--model flux2).`);
  const names = [];
  for (const [i, f] of refs.entries()) names.push(await upload(url, f, `${tag}_ref${i}${path.extname(f) || '.png'}`));
  const p = paint ? {canvas: await upload(url, paint.canvas, `${tag}_canvas.png`), mask: await upload(url, paint.mask, `${tag}_mask.png`)} : null;
  const g = build(fam, {prompt, w, h, seed, steps, cfg, refs: names, tag, paint: p});
  const v = validate(g, await objectInfo(url));
  if (!v.ok) throw new Error('the workflow does not fit this ComfyUI: ' + v.errors.join('; '));
  const r = await run(url, g);
  const mainFile = fam.files.unet || fam.files.ckpt;
  return {buf: r.buf, seconds: r.seconds, model: mainFile, family: fam.id, steps: g.ks?.inputs.steps || g.sch?.inputs.steps, seed, graph: g};
}
