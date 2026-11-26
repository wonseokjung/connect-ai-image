// Platform sizes and the size the engine draws for each shape (about 1 megapixel, sides in steps of 16).
import fs from 'node:fs';
import path from 'node:path';
import {KIT} from './name.mjs';

export function loadPlatforms(file = path.join(KIT, 'platforms.json')) {
  const all = JSON.parse(fs.readFileSync(file, 'utf8'));
  delete all._about;
  for (const [k, p] of Object.entries(all)) {
    if (!(p.w > 0 && p.h > 0)) throw new Error(`platforms.json: ${k} needs w and h`);
    p.key = k;
    p.shape = p.shape || shapeName(p.w, p.h);
  }
  return all;
}

export const shapeName = (w, h) => {
  const r = w / h;
  const known = [['1:1', 1], ['4:5', 0.8], ['3:4', 0.75], ['2:3', 2 / 3], ['9:16', 9 / 16], ['3:2', 1.5], ['4:3', 4 / 3], ['16:9', 16 / 9], ['1.91:1', 1.91], ['21:9', 21 / 9]];
  const hit = known.find(([, v]) => Math.abs(Math.log(r / v)) < 0.02);
  return hit ? hit[0] : `${w}x${h}`;
};

export const shapeRatio = (shape) => {
  const m = String(shape).match(/^([\d.]+)[:x]([\d.]+)$/);
  if (!m) throw new Error(`shape "${shape}" is not like 4:5 or 1080x1350`);
  return Number(m[1]) / Number(m[2]);
};

// the drawing size for a shape: w*h close to `mp` megapixels, both sides multiples of 16
export function workSize(shape, mp = 1.05) {
  const r = shapeRatio(shape);
  let best = null;
  for (let h = 512; h <= 2048; h += 16) {
    const w = Math.round((h * r) / 16) * 16;
    if (w < 256 || w > 2048) continue;
    const score = Math.abs(Math.log(w / h / r)) * 4 + Math.abs(Math.log((w * h) / (mp * 1e6)));
    if (!best || score < best.score) best = {w, h, score};
  }
  return {w: best.w, h: best.h};
}

export function pick(platforms, want) {
  const keys = String(want || 'naver_blog,threads,instagram_feed').split(',').map((s) => s.trim()).filter(Boolean);
  if (keys.includes('all')) return Object.values(platforms);
  const bad = keys.filter((k) => !platforms[k] && !/^\d+x\d+$/.test(k));
  if (bad.length) throw new Error(`unknown size: ${bad.join(', ')}. Use ${Object.keys(platforms).join(', ')}, all, or WxH like 1200x800.`);
  return keys.map((k) => platforms[k] || (() => { const [w, h] = k.split('x').map(Number); return {key: k, label: k, w, h, shape: shapeName(w, h), verified: false}; })());
}
