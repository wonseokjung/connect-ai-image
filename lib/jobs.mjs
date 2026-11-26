// What a solo founder or creator asks for, turned into jobs for the pipeline.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {runJobs} from './run.mjs';
import {workSize, shapeName} from './platforms.mjs';
import {buildPrompt, readItems, slug, characterSheetPrompt, characterScenePrompt, loadStyle} from './prompts.mjs';
import {guardCharacter} from './guard.mjs';

const styleText = (st) => (st ? [st.look, st.light, st.colors, st.texture, st.camera].filter(Boolean).join('. ') : '');
const gtext = (subject, st, text) => [subject, styleText(st), text].filter(Boolean).join('. ');

// one sentence -> n pictures, every size asked for
export async function draw({subject, platforms, style, text = '', n = 1, id, ...o}) {
  const base = id || slug(subject).slice(0, 32).replace(/-+$/, '') || 'picture';
  const jobs = Array.from({length: n}, (_, i) => ({id: n > 1 ? `${base}-${i + 1}` : base, subject, text, platforms, prompt: buildPrompt(subject, style, {text}), guardText: gtext(subject, style, text)}));
  return runJobs({...o, jobs, style, title: o.title || subject.slice(0, 60)});
}

// one style sheet -> many pictures that look like one set. --anchor: the first picture is also the style reference of the rest
export async function series({items, platforms, style, anchor = false, ...o}) {
  const list = readItems(items);
  if (!list.length) throw new Error('no items: one line per picture, "id | what to draw"');
  const mk = (it, refs = []) => ({id: it.id, subject: it.subject, platforms, refs, prompt: refs.length ? buildPrompt(`${it.subject}. Same photographic style, light, colours and texture as the reference picture, but a new scene`, style) : buildPrompt(it.subject, style), guardText: gtext(it.subject, style)});
  if (!anchor) return runJobs({...o, jobs: list.map((it) => mk(it)), style, title: o.title || `${style?.name || 'series'}, ${list.length} pictures`});
  const first = await runJobs({...o, jobs: [mk(list[0])], style, title: o.title || `${style?.name || 'series'}, ${list.length} pictures`});
  const d = Object.values(first.ledger.drawings).find((x) => x.job === list[0].id);
  const ref = d ? path.join(o.outDir, d.file) : null;
  return runJobs({...o, jobs: list.slice(1).map((it) => mk(it, ref ? [ref] : [])), style, title: first.ledger.title});
}

// a made-up character: first a reference sheet, then every scene drawn with the sheet as its reference
export async function character({file, scenes, platforms, style, ...o}) {
  const ch = typeof file === 'object' ? file : JSON.parse(fs.readFileSync(file, 'utf8'));
  const g = guardCharacter(ch);
  if (!g.ok) throw new Error('character sheet stopped: ' + g.findings.filter((f) => f.level === 'block').map((f) => f.message + ' ' + f.fix).join(' '));
  style = style || (ch.style ? loadStyle(ch.style) : null);
  const id = slug(ch.name || 'character');
  const sheetSize = {key: 'sheet', label: 'Character sheet', w: 1920, h: 1080, shape: '16:9', verified: false};
  const title = o.title || `${ch.name}, character sheet + ${scenes.length} scenes`;
  const r1 = await runJobs({...o, jobs: [{id: `${id}-sheet`, kind: 'character-sheet', subject: `${ch.name}: character sheet`, platforms: [sheetSize], prompt: characterSheetPrompt(ch, style), guardText: [ch.look, ch.outfit].join('. ')}], style, title});
  const d = Object.values(r1.ledger.drawings).find((x) => x.job === `${id}-sheet`);
  if (!d) return r1; // waiting for the agent, or stopped
  const sheetFile = path.join(o.outDir, d.file);
  const jobs = scenes.map((sc, i) => ({id: `${id}-${i + 1}-${slug(sc).split('-').slice(0, 2).join('-')}`, kind: 'character-scene', subject: `${ch.name}, ${sc}`, platforms, refs: [sheetFile], prompt: characterScenePrompt(ch, sc, style), guardText: gtext(sc, style)}));
  return runJobs({...o, jobs, style, title});
}

// your picture redrawn in a style sheet's look, same composition
export async function restyle({image, platforms, style, ...o}) {
  if (!style) throw new Error('restyle needs --style');
  const m = await sharp(image).metadata();
  platforms = platforms?.length ? platforms : [{key: 'restyled', label: 'Restyled', w: m.width, h: m.height, shape: shapeName(m.width, m.height)}];
  const id = `${slug(path.basename(image, path.extname(image)))}-${style.name || 'style'}`;
  // keep a copy of your picture next to the run, so the sheet can show it before / after
  const work = path.join(o.outDir, '_work');
  fs.mkdirSync(work, {recursive: true});
  const before = path.join(work, `before_${path.basename(image)}`);
  if (path.resolve(image) !== path.resolve(before)) fs.copyFileSync(image, before);
  image = before;
  const prompt = buildPrompt(`Redraw the reference picture in a new look. Keep the same composition, the same subjects in the same places`, style);
  return runJobs({...o, jobs: [{id, kind: 'restyle', subject: `${path.basename(image).replace(/^before_/, '')} in ${style.name}`, platforms, refs: [image], prompt, guardText: styleText(style)}], style, title: o.title || `Restyle: ${path.basename(image).replace(/^before_/, '')}`});
}

// your picture to other sizes. Default: crop in code (no AI). --extend: the engine paints the missing sides, your picture stays pixel for pixel in the middle
export async function resize({image, platforms, extend = false, contain = false, ...o}) {
  const id = slug(path.basename(image, path.extname(image))) || 'picture';
  if (!extend) return runJobs({...o, jobs: [{id, kind: 'resize', subject: path.basename(image), platforms, source: image, fitMode: contain ? 'contain' : 'cover', guardText: 'resize'}], title: o.title || `Resize: ${path.basename(image)}`, engine: 'comfy'});
  // --extend: the engine redraws the same scene in the new shape, with your picture as the reference.
  // It is a new drawing of your scene (not your exact pixels). For your exact pixels, resize without --extend.
  const byShape = new Map();
  for (const p of platforms) { if (!byShape.has(p.shape)) byShape.set(p.shape, []); byShape.get(p.shape).push(p); }
  const work = path.join(o.outDir, '_work');
  fs.mkdirSync(work, {recursive: true});
  const ref = path.join(work, `${id}_ref.png`);
  if (!fs.existsSync(ref)) await sharp(image).rotate().png().toFile(ref);
  const jobs = [];
  for (const [shape, ps] of byShape) {
    jobs.push({id: `${id}-${shape.replace(/[:.]/g, '-')}`, kind: 'extend', subject: `${path.basename(image)} in ${shape}`, platforms: ps, refs: [ref], prompt: buildPrompt('The same scene as the reference picture, framed for a new shape: the same objects in the same arrangement, the same place, light and colours, with more of the surroundings visible at the new edges'), guardText: 'extend'});
  }
  return runJobs({...o, jobs, title: o.title || `Extend: ${path.basename(image)}`});
}

