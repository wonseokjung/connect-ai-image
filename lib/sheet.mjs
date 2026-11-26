// One contact sheet of every picture in a run, with what made each one under it.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SERIF = "'Bodoni 72', 'Didot', 'Playfair Display', Georgia, serif";
const SANS = "'Helvetica Neue', 'Inter', 'Apple SD Gothic Neo', 'Noto Sans KR', Arial, sans-serif";
const fit = (str, px, size) => { const max = Math.max(4, Math.floor(px / (size * 0.5))); return str.length > max ? str.slice(0, max - 1) + '…' : str; };
const C = {src: '#8C8379', bg: '#0B0A09', panel: '#141210', gold: '#D6892A', ivory: '#EBE2D2', dim: '#8C8379', ok: '#7FB069', look: '#D6892A', fail: '#E0605A'};

export async function contactSheet(outDir, L, {width = 2400, rowH = 340, file = 'contact_sheet.jpg'} = {}) {
  const pad = 40, gap = 22, labelH = 58, headH = 170, footH = 70;
  const byJob = new Map();
  for (const o of Object.values(L.outputs)) { if (!byJob.has(o.job)) byJob.set(o.job, []); byJob.get(o.job).push(o); }
  // restyle and extend: show the picture it started from first (before / after)
  for (const [job, outs] of byJob) {
    const d = Object.values(L.drawings).find((x) => x.job === job && (x.kind === 'restyle' || x.kind === 'extend') && x.refs?.length);
    const f = d && path.join(outDir, '_work', d.refs[0]);
    if (f && fs.existsSync(f)) { const m = await sharp(f).metadata(); outs.unshift({job, file: path.relative(outDir, f), label: 'Your picture', w: m.width, h: m.height, status: 'src', src: true}); }
  }
  const tiles = [];
  // blocks (one per picture, its sizes side by side) flow left to right. A block wider than the sheet wraps onto
  // the next line at full height (never shrunk, so every label stays readable).
  const lineH = 34 + rowH + labelH + gap + 10;
  const maxW = width - 2 * pad;
  let x = pad, y = headH, used = false;
  for (const [job, outs] of byJob) {
    const ws = outs.map((o) => Math.min(maxW, Math.round((rowH * o.w) / o.h)));
    const total = ws.reduce((a, b) => a + b, 0) + gap * (outs.length - 1);
    if (used && (x + Math.min(total, ws[0] + 200) > width - pad)) { x = pad; y += lineH; }
    const head = {type: 'row', job, x, y: y + 22, w: 0};
    tiles.push(head);
    let headLineY = y;
    outs.forEach((o, i) => {
      const w = ws[i], h = Math.round((w * o.h) / o.w);
      if (x + w > width - pad && x > pad) { x = pad; y += lineH; }
      tiles.push({type: 'img', o, x, y: y + 34, w, h});
      if (y === headLineY) head.w = x + w - head.x;
      x += w + gap;
    });
    x += gap * 1.5;
    used = true;
  }
  y += lineH;
  // a short run gets a narrower sheet, not a wide empty one
  width = Math.min(width, Math.max(1400, Math.round(Math.max(...tiles.map((t) => t.x + t.w), 0) + pad)));
  const H = y + footH;
  const svg = [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}">`, `<rect width="100%" height="100%" fill="${C.bg}"/>`,
    `<text x="${pad}" y="62" font-family="${SANS}" font-size="20" letter-spacing="6" fill="${C.gold}">CONNECT AI LAB  ·  AI IMAGE EMPLOYEE</text>`,
    (/[\u3131-\uD79D]/.test(L.title || '') ? `<text x="${pad}" y="124" font-family="${SANS}" font-weight="300" font-size="48" fill="${C.ivory}">${esc(L.title)}</text>` : `<text x="${pad}" y="128" font-family="${SERIF}" font-size="56" fill="${C.ivory}">${esc(L.title || 'connect-ai-image')}</text>`),
    `<line x1="${pad}" y1="150" x2="${width - pad}" y2="150" stroke="${C.gold}" stroke-opacity="0.45" stroke-width="1.5"/>`];
  const comps = [];
  for (const t of tiles) {
    if (t.type === 'row') {
      const d = Object.values(L.drawings).find((x) => x.job === t.job);
      const madeBy = d ? `${d.engine}${d.model ? ' · ' + d.model.replace(/\.safetensors$/, '') : ''}${d.license ? ' · ' + d.license : ''}` : '';
      svg.push(`<text x="${t.x}" y="${t.y}" font-family="${SANS}" font-size="21" fill="${C.ivory}" font-weight="600">${byJob.size === 1 ? '' : esc(t.job)}<tspan dx="${byJob.size === 1 ? 0 : 18}" font-size="16" font-weight="400" fill="${C.dim}">${esc(t.w > 700 || byJob.size === 1 ? madeBy : '')}</tspan></text>`);
      continue;
    }
    const {o, x, y: ty, w, h} = t;
    comps.push({input: await sharp(path.join(outDir, o.file)).resize(w, h, {fit: 'fill'}).toBuffer(), left: x, top: ty});
    const d = L.drawings[o.drawing];
    const col = C[o.status] || C.dim;
    svg.push(`<rect x="${x - 1}" y="${ty - 1}" width="${w + 2}" height="${h + 2}" fill="none" stroke="${C.gold}" stroke-opacity="0.25"/>`);
    svg.push(`<circle cx="${x + 7}" cy="${ty + h + 22}" r="6" fill="${col}"/>`);
    svg.push(`<text x="${x + 20}" y="${ty + h + 28}" font-family="${SANS}" font-size="18" fill="${C.ivory}">${esc(fit(o.label, w - 24, 18))}</text>`);
    const sec = o.src ? '' : d?.seconds != null ? ` · ${Math.round(d.seconds)} s` : '';
    svg.push(`<text x="${x}" y="${ty + h + 50}" font-family="${SANS}" font-size="15" fill="${C.dim}">${esc(fit(`${o.w}x${o.h}${o.src ? ' · before' : `${o.verified ? ' (official)' : ''} · ${d?.engine || ''}${sec}`}`, w, 15))}</text>`);
  }
  svg.push(`<text x="${pad}" y="${H - 28}" font-family="${SANS}" font-size="17" fill="${C.dim}">${tiles.some((t) => t.o?.src) ? 'Every picture here except Your picture is AI-made.' : 'Every picture here is AI-made.'} Under each: size, engine, seconds to draw. Green = checks passed, gold = look once, red = do not use.  connect-ai-image</text>`);
  svg.push('</svg>');
  const out = path.join(outDir, file);
  await sharp(Buffer.from(svg.join(''))).composite(comps).jpeg({quality: 88, mozjpeg: true}).toFile(out);
  return out;
}
