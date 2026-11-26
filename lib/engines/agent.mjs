// engine "agent": the coding agent you already pay for (Antigravity, Codex, ...) draws with its own image tool,
// inside your existing plan. Pass 1 writes one folder per picture (prompt.txt, size, reference pictures) and
// _agent/jobs.json. Your agent draws each one and saves image.png in that folder. Pass 2 = the same command again.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const name = 'agent';
const DONE = ['image.png', 'image.jpg', 'image.jpeg', 'image.webp'];

export function generate({prompt, w, h, refs = [], outDir, tag}) {
  const dir = path.join(outDir, '_agent', `${tag}_${crypto.createHash('md5').update(prompt + refs.join('|')).digest('hex').slice(0, 6)}`);
  fs.mkdirSync(dir, {recursive: true});
  const done = DONE.map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
  if (done) return {file: done, seconds: 0, model: null, source: path.relative(outDir, done)};
  fs.writeFileSync(path.join(dir, 'prompt.txt'), prompt + '\n');
  const refNames = refs.map((f, i) => { const n = `ref${i + 1}${path.extname(f) || '.png'}`; fs.copyFileSync(f, path.join(dir, n)); return path.relative(outDir, path.join(dir, n)); });
  return {pending: {tag, prompt: path.relative(outDir, path.join(dir, 'prompt.txt')), refs: refNames, size: `${w}x${h}`, save_as: path.relative(outDir, path.join(dir, 'image.png'))}};
}

export function writeJobs(outDir, jobs) {
  const f = path.join(outDir, '_agent', 'jobs.json');
  fs.mkdirSync(path.dirname(f), {recursive: true});
  fs.writeFileSync(f, JSON.stringify({
    base: 'Paths are relative to the run folder (the folder that holds _agent/).',
    how: 'For each job: read prompt.txt and draw ONE new picture with your own image tool, about the given size and the same shape. If refs are listed, give them to your tool as reference pictures (same character, same style, or the picture to edit). Save it as save_as (PNG). Do not add words, logos or people that are not in the prompt. Then run the same command again.',
    jobs,
  }, null, 2) + '\n');
  return f;
}
