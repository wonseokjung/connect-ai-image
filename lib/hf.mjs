// Model picker. Search Hugging Face's public API (no login) for open image models, read each one's licence,
// match them to what this computer can hold, and recommend a few. A small curated list (catalog.json) works offline.
import fs from 'node:fs';
import path from 'node:path';
import {KIT} from './name.mjs';

export const CATALOG = JSON.parse(fs.readFileSync(path.join(KIT, 'catalog.json'), 'utf8'));
const API = 'https://huggingface.co/api/models';
const COMMERCIAL = /^(apache-2\.0|mit|openrail\+\+|openrail|creativeml-openrail-m|bsd|cc0-1\.0|cc-by-4\.0)$/i;
const NONCOMMERCIAL = /non-?commercial|(^|-)nc(-|$)|flux-1-dev|flux-dev/i;

export function licenseNote(lic) {
  const l = String(lic || 'unknown').toLowerCase();
  if (COMMERCIAL.test(l)) return {license: l, commercial: true, note: l.startsWith('openrail') ? 'commercial use allowed, with use restrictions' : 'commercial use allowed'};
  if (l === 'unknown') return {license: l, commercial: null, note: 'no licence on the card: do not use it for work'};
  return {license: l, commercial: NONCOMMERCIAL.test(l) ? false : null, note: NONCOMMERCIAL.test(l) ? 'non-commercial or custom licence: read it before you sell pictures' : 'custom licence: read it'};
}

async function getJson(url, timeout = 12000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeout);
  try {
    const r = await fetch(url, {signal: ac.signal, headers: {'User-Agent': 'connect-ai-image'}});
    if (!r.ok) throw new Error(`${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

// live search: text-to-image models sorted by downloads. Returns [] when offline.
export async function search({query = '', limit = 30} = {}) {
  const q = new URLSearchParams({pipeline_tag: 'text-to-image', sort: 'downloads', direction: '-1', limit: String(limit)});
  if (query) q.set('search', query);
  try {
    const list = await getJson(`${API}?${q}`);
    return list.map((m) => {
      const lic = (m.tags || []).find((t) => t.startsWith('license:'))?.slice(8) || 'unknown';
      return {id: m.id, downloads: m.downloads, likes: m.likes, created: m.createdAt, gated: m.gated || false, ...licenseNote(lic), known: CATALOG.models.find((c) => c.card.endsWith('/' + m.id) || c.repo === m.id)?.id || null};
    });
  } catch { return []; }
}

// read one repo's files and sizes, and its licence, live (to check the catalog is still right)
export async function repoInfo(repo) {
  try {
    const d = await getJson(`${API}/${repo}?blobs=true`);
    return {id: d.id, gated: d.gated, license: d.cardData?.license || 'unknown', files: (d.siblings || []).filter((s) => /\.(safetensors|gguf)$/.test(s.rfilename)).map((s) => ({path: s.rfilename, bytes: s.size}))};
  } catch { return null; }
}

const gb = (b) => Math.round((b / 1e9) * 10) / 10;
export const downloadBytes = (model, have = []) => model.files.filter((f) => !have.includes(f.file)).reduce((a, f) => a + (f.bytes || 0), 0);

// pick up to n: fits this computer, commercial-OK first, our builder can run it, already-downloaded files count for free
export function recommend(m, {have = [], n = 3} = {}) {
  const rows = CATALOG.models.map((c) => {
    const fits = c.memGB <= m.budgetGB;
    const dl = downloadBytes(c, have);
    const ready = c.files.length && dl === 0;
    let score = 0;
    if (c.builder === false) score -= 100;
    if (!fits) score -= 50;
    if (c.commercial) score += 20;
    if (ready) score += 30;
    if (c.edit) score += 10;
    if (c.tested) score += 15;
    score -= gb(dl) / 4;
    const speed = m.kind === 'cpu' ? 'very slow on a CPU' : c.steps <= 4 ? 'fast (4 steps)' : c.steps <= 10 ? `fast (${c.steps} steps)` : `slower (${c.steps} steps)`;
    return {...c, fits, ready, downloadGB: gb(dl), score, speed, reason: `${c.why}. ${fits ? `Fits: needs about ${c.memGB} GB, you have about ${m.budgetGB} GB for drawing.` : `Too big here: needs about ${c.memGB} GB, you have about ${m.budgetGB} GB.`}${c.tested ? ' Tested with this kit.' : ''}${ready ? ' Already on your ComfyUI.' : c.files.length ? ` Download ${gb(dl)} GB from huggingface.co/${c.repo}.` : ''}`};
  });
  return rows.sort((a, b) => b.score - a.score).slice(0, n);
}
