// Pictures in, pictures out, with sharp. Plus the numbers the checks need (brightness, spread, a 64-bit
// difference hash for near-duplicates, the main colours).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

sharp.cache(false);

export async function info(file) {
  try {
    const st = fs.statSync(file);
    if (!st.size) return {ok: false, error: 'empty file (0 bytes)'};
    const meta = await sharp(file).metadata();
    const s = await sharp(file).rotate().removeAlpha().stats();
    const mean = s.channels.reduce((a, c) => a + c.mean, 0) / 3;
    const std = s.channels.reduce((a, c) => a + c.stdev, 0) / 3;
    return {ok: true, w: meta.autoOrient?.width || meta.width, h: meta.autoOrient?.height || meta.height, format: meta.format, bytes: st.size, mean, std, dhash: await dhash(file), colors: await mainColors(file)};
  } catch (e) {
    return {ok: false, error: 'not a readable image: ' + String(e.message || e).split('\n')[0]};
  }
}

// difference hash: 9x8 grey, compare neighbours -> 64 bits as a hex string
export async function dhash(file) {
  const {data} = await sharp(file).rotate().greyscale().resize(9, 8, {fit: 'fill', kernel: 'cubic'}).raw().toBuffer({resolveWithObject: true});
  let bits = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += data[y * 9 + x] > data[y * 9 + x + 1] ? '1' : '0';
  return BigInt('0b' + bits).toString(16).padStart(16, '0');
}
export const hamming = (a, b) => { let x = BigInt('0x' + a) ^ BigInt('0x' + b), n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };

// main colours: 32x32 thumbnail, 4 levels per channel, the 5 biggest buckets (their average colour + share)
export async function mainColors(file, k = 5) {
  const {data} = await sharp(file).rotate().removeAlpha().resize(32, 32, {fit: 'fill'}).raw().toBuffer({resolveWithObject: true});
  const b = new Map();
  for (let i = 0; i < data.length; i += 3) {
    const key = (data[i] >> 6) * 16 + (data[i + 1] >> 6) * 4 + (data[i + 2] >> 6);
    const e = b.get(key) || [0, 0, 0, 0];
    e[0] += data[i]; e[1] += data[i + 1]; e[2] += data[i + 2]; e[3]++;
    b.set(key, e);
  }
  const n = data.length / 3;
  return [...b.values()].sort((x, y) => y[3] - x[3]).slice(0, k).map((e) => ({hex: hex([e[0] / e[3], e[1] / e[3], e[2] / e[3]]), share: +(e[3] / n).toFixed(3)}));
}
export const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
export const rgbOf = (h) => { const m = String(h).replace('#', ''); return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16)); };
export const colorDist = (a, b) => { const [x, y] = [rgbOf(a), rgbOf(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

// fit a picture to exactly w x h. cover = crop the middle (default). contain = whole picture on a blurred copy of itself.
export async function fit(src, w, h, {mode = 'cover', position = 'attention'} = {}) {
  if (mode === 'contain') {
    const bg = await sharp(src).rotate().resize(w, h, {fit: 'cover'}).blur(40).modulate({brightness: 0.55}).toBuffer();
    const fg = await sharp(src).rotate().resize(w, h, {fit: 'inside'}).toBuffer();
    return sharp(bg).composite([{input: fg, gravity: 'centre'}]);
  }
  return sharp(src).rotate().resize(w, h, {fit: 'cover', position: position === 'attention' ? sharp.strategy.attention : 'centre', kernel: 'lanczos3'});
}

// write with an honest description inside the file (EXIF ImageDescription / Software)
export async function write(pipe, file, {note = '', quality = 92} = {}) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  let s = pipe.withExif({IFD0: {ImageDescription: note.slice(0, 250), Software: 'connect-ai-image'}});
  if (/\.jpe?g$/i.test(file)) s = s.flatten({background: '#000000'}).jpeg({quality, mozjpeg: true, chromaSubsampling: '4:4:4'});
  else if (/\.webp$/i.test(file)) s = s.webp({quality});
  else s = s.png();
  await s.toFile(file);
  return file;
}
