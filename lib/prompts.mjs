// Style sheet + subject -> one prompt. The same style lines go into every picture of a series.
import fs from 'node:fs';
import path from 'node:path';
import {KIT} from './name.mjs';

export function listStyles() {
  return fs.readdirSync(path.join(KIT, 'styles')).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
}

export function loadStyle(s) {
  if (!s) return null;
  if (typeof s === 'object') return s;
  const f = fs.existsSync(s) ? s : path.join(KIT, 'styles', s.replace(/\.json$/, '') + '.json');
  if (!fs.existsSync(f)) throw new Error(`no style "${s}". Use one of ${listStyles().join(', ')}, or a .json file of your own (copy one from styles/).`);
  const st = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (!st.look) throw new Error(`${f}: a style sheet needs at least "look"`);
  st.palette = (st.palette || []).filter((c) => /^#[0-9a-f]{6}$/i.test(c));
  return st;
}

export const NO_TEXT = 'No text, no letters, no numbers, no logo, no watermark, no signature.';

export function buildPrompt(subject, style, {text = '', extra = ''} = {}) {
  const parts = [String(subject).trim().replace(/[.\s]+$/, '') + '.'];
  if (style) {
    parts.push(style.look + '.');
    if (style.light) parts.push(`Light: ${style.light}.`);
    if (style.colors || style.palette?.length) parts.push(`Colour palette: ${style.colors || style.palette.join(', ')}.`);
    if (style.texture) parts.push(style.texture + '.');
    if (style.camera) parts.push(style.camera + '.');
  }
  if (extra) parts.push(extra);
  parts.push(text ? `The only words anywhere in the picture are "${text}", spelled exactly, in clean simple letters. No other text, no logo, no watermark.` : NO_TEXT);
  return parts.join(' ');
}

// "id | subject" lines (or just "subject"); # starts a comment
export function readItems(fileOrText) {
  const raw = fs.existsSync(fileOrText) ? fs.readFileSync(fileOrText, 'utf8') : String(fileOrText);
  const out = [];
  for (const line of raw.split(/\r?\n/)) {
    const l = line.trim();
    if (!l || l.startsWith('#')) continue;
    const [a, b] = l.includes('|') ? l.split('|').map((x) => x.trim()) : [null, l];
    out.push({id: slug(a || b).slice(0, 40) || `item${out.length + 1}`, subject: b});
  }
  return out;
}

export const slug = (s) => String(s).toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export function characterSheetPrompt(ch, style) {
  return buildPrompt(`Character design reference sheet of one made-up person: ${ch.look}, wearing ${ch.outfit}. The same person shown four times side by side, full body: front view, three-quarter view, side view, back view, standing straight, plus three small head close-ups with calm, smiling and thinking faces. Plain light grey background, even studio light, consistent proportions`, null, {extra: style ? `Rendered as a ${style.look}, colours ${style.colors || ''}.` : ''});
}

export function characterScenePrompt(ch, scene, style) {
  return buildPrompt(`The same person as in the reference sheet (same face, same hair, same ${ch.outfit}), ${scene}`, style);
}
