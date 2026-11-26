// One contact sheet of every picture in a run, with what made each one under it.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SERIF = "'Bodoni 72', 'Didot', 'Playfair Display', Georgia, serif";
const SANS = "'Helvetica Neue', 'Inter', 'Apple SD Gothic Neo', 'Noto Sans KR', Arial, sans-serif";
const C = {bg: '#0B0A09', panel: '#141210', gold: '#D6892A', ivory: '#EBE2D2', dim: '#8C8379', ok: '#7FB069', look: '#D6892A', fail: '#E0605A'};

export async function contactSheet(outDir, L, {width = 2400, rowH = 340, file = 'contact_sheet.jpg'} = {}) {
  const pad = 40, gap = 22, labelH = 58, headH = 170, footH = 70;
  const byJob = new Map();
  for (const o of Object.values(L.outputs)) { if (!byJob.has(o.job)) byJob.set(o.job, []); byJob.get(o.job).push(o); }
  const tiles = [];
  // blocks (one per picture, its sizes side by side) flow left to right and wrap
  let x = pad, y = headH, lineH = 0;
  for (const [job, outs] of byJob) {
    const ws = outs.map((o) => Math.round((rowH * o.w) / o.h));
    let bw = ws.reduce((a, b) => a + b, 0) + gap * (outs.length - 1);
    const scale = bw > width - 2 * pad ? (width - 2 * pad) / bw : 1;
    const h = Math.round(rowH * scale);
    bw = Math.round(bw * scale);
    if (x + bw > width - pad && x > pad) { x = pad; y += lineH; lineH = 0; }
    tiles.push({type: 'row', job, x, y: y + 22, w: bw});
    let tx = x;
    outs.forEach((o, i) => { const w = Math.round(ws[i] * scale); tiles.push({type: 'img', o, x: tx, y: y + 34, w, h}); tx += w + gap; });
    x += bw + gap * 2.5;
    lineH = Math.max(lineH, 34 + h + labelH + gap + 10);
  }
  y += lineH;
  // a short run gets a narrower sheet, not a wide empty one
  width = Math.min(width, Math.max(1400, Math.round(Math.max(...tiles.map((t) => t.x + t.w), 0) + pad)));
  const H = y + footH;
  const svg = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}">`, `<rect width="100%" height="100%" fill="${C.bg}"/>`,
    `<text x="${pad}" y="62" font-family="${SANS}" font-size="20" letter-spacing="6" fill="${C.gold}">CONNECT AI LAB  ·  AI IMAGE EMPLOYEE</text>`,
    `<text x="${pad}" y="128" font-family="${SERIF}" font-size="56" fill="${C.ivory}">${esc(L.title || 'connect-ai-image')}</text>`,
    `<line x1="${pad}" y1="150" x2="${width - pad}" y2="150" stroke="${C.gold}" stroke-opacity="0.45" stroke-width="1.5"/>`];
  const comps = [];
  for (const t of tiles) {
    if (t.type === 'row') {
      const d = Object.values(L.drawings).find((x) => x.job === t.job);
      const madeBy = d ? `${d.engine}${d.model ? ' · ' + d.model.replace(/\.safetensors$/, '') : ''}${d.license ? ' · ' + d.license : ''}` : '';
      svg.push(`<text x="${t.x}" y="${t.y}" font-family="${SANS}" font-size="21" fill="${C.ivory}" font-weight="600">${esc(t.job)}<tspan font-size="16" font-weight="400" fill="${C.dim}">   ${esc(t.w > 700 ? madeBy : '')}</tspan></text>`);
      continue;
    }
    const {o, x, y: ty, w, h} = t;
    comps.push({input: await sharp(path.join(outDir, o.file)).resize(w, h, {fit: 'fill'}).toBuffer(), left: x, top: ty});
    const d = L.drawings[o.drawing];
    const col = C[o.status] || C.dim;
    svg.push(`<rect x="${x - 1}" y="${ty - 1}" width="${w + 2}" height="${h + 2}" fill="none" stroke="${C.gold}" stroke-opacity="0.25"/>`);
    svg.push(`<circle cx="${x + 7}" cy="${ty + h + 22}" r="6" fill="${col}"/>`);
    svg.push(`<text x="${x + 20}" y="${ty + h + 28}" font-family="${SANS}" font-size="18" fill="${C.ivory}">${esc(o.label)}</text>`);
    const sec = d?.seconds != null ? ` · ${Math.round(d.seconds)} s` : '';
    svg.push(`<text x="${x}" y="${ty + h + 50}" font-family="${SANS}" font-size="15" fill="${C.dim}">${o.w}x${o.h}${o.verified ? ' (official)' : ''} · ${esc(d?.engine || '')}${sec}</text>`);
  }
  svg.push(`<text x="${pad}" y="${H - 28}" font-family="${SANS}" font-size="17" fill="${C.dim}">Every picture here is AI-made. Under each: size, engine, seconds to draw. Green = checks passed, gold = look once, red = do not use.  connect-ai-image</text>`);
  svg.push('</svg>');
  const out = path.join(outDir, file);
  await sharp(Buffer.from(svg.join(''))).composite(comps).jpeg({quality: 88, mozjpeg: true}).toFile(out);
  return out;
}
