// Checks on finished pictures. fail = do not use it. look = use it after a look.
import {info, hamming, colorDist} from './img.mjs';

export const LIMITS = {dark: 10, bright: 248, flat: 5, dup: 6, drift: 95};

export function checkOne(inf, want = null) {
  const out = [];
  if (!inf.ok) return [{level: 'fail', rule: 'broken', message: inf.error}];
  if (want && (inf.w !== want.w || inf.h !== want.h)) out.push({level: 'fail', rule: 'size', message: `${inf.w}x${inf.h}, should be ${want.w}x${want.h}`});
  if (inf.std < LIMITS.flat) out.push({level: 'fail', rule: 'blank', message: `almost one flat colour (spread ${inf.std.toFixed(1)}): an empty or failed picture`});
  else if (inf.mean < LIMITS.dark) out.push({level: 'fail', rule: 'black', message: `almost black (brightness ${inf.mean.toFixed(1)} of 255)`});
  else if (inf.mean > LIMITS.bright) out.push({level: 'fail', rule: 'white', message: `almost white (brightness ${inf.mean.toFixed(1)} of 255)`});
  return out;
}

// near-duplicates among different drawings (not among sizes of the same drawing)
export function nearDuplicates(items, limit = LIMITS.dup) {
  const pairs = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (!a.dhash || !b.dhash || a.group === b.group) continue;
    const d = hamming(a.dhash, b.dhash);
    if (d <= limit) pairs.push({a: a.id, b: b.id, distance: d});
  }
  return pairs;
}

// how far the picture's main colours are from the style sheet's palette (0 = same colours)
export function paletteDrift(colors, palette) {
  if (!palette?.length || !colors?.length) return null;
  // each main colour of the picture, weighted by its share, to its nearest palette colour
  let sum = 0, w = 0;
  for (const c of colors) { sum += c.share * Math.min(...palette.map((p) => colorDist(c.hex, p))); w += c.share; }
  return Math.round(sum / (w || 1));
}

export async function checkFiles(files, {want = null, groupOf = null} = {}) {
  const rows = [];
  for (const f of files) {
    const inf = await info(f);
    rows.push({file: f, info: inf, findings: checkOne(inf, typeof want === 'function' ? want(f) : want)});
  }
  const dups = nearDuplicates(rows.map((r, i) => ({id: r.file, group: (groupOf && groupOf(r.file)) ?? i, dhash: r.info.dhash})));
  for (const d of dups) rows.find((r) => r.file === d.b).findings.push({level: 'look', rule: 'near-duplicate', message: `almost the same picture as ${d.a} (distance ${d.distance} of 64)`});
  return rows;
}
