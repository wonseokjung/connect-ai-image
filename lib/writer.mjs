// Working with connect-ai-writer (the AI writing employee). Its run folder has one post.md per platform with
// [image: ...] lines. We read it, plan one picture per [image: gen ...] line (and, with --sections, one per
// "## " section that has no picture yet), draw them, put the files in <run>/source/files/ and write
// [image: file <name> "alt"] back into post.md, which the writer's `build` already understands.
import fs from 'node:fs';
import path from 'node:path';
import {runJobs} from './run.mjs';
import {buildPrompt} from './prompts.mjs';
import {shapeName} from './platforms.mjs';

// the writer's own picture sizes (connect-ai-writer platforms.json, v0.3)
export const WRITER_SIZES = {threads: [1080, 1350], naver: [1600, 900], x: [1600, 900], linkedin: [1200, 1200], instagram: [1080, 1350], tistory: [1600, 900], brunch: [1600, 900], article: [1600, 900], newsletter: [1200, 630]};
const GEN = /^\s*\[image:\s*gen\s+(.+?)\]\s*$/i;

export function readRun(runDir) {
  if (!fs.existsSync(path.join(runDir, 'run.json'))) throw new Error(`${runDir} is not a connect-ai-writer run folder (no run.json)`);
  const posts = [];
  for (const p of fs.readdirSync(runDir)) {
    const f = path.join(runDir, p, 'post.md');
    if (WRITER_SIZES[p] && fs.existsSync(f)) posts.push({platform: p, file: f, lines: fs.readFileSync(f, 'utf8').split('\n')});
  }
  return posts;
}

export function findSlots(posts, {sections = false} = {}) {
  const slots = [];
  for (const post of posts) {
    let n = 0;
    const L = post.lines;
    L.forEach((line, i) => {
      const g = line.match(GEN);
      if (g) slots.push({id: `ai-${post.platform}-${String(++n).padStart(2, '0')}`, platform: post.platform, kind: 'gen', line: i, marker: line.trim(), prompt: g[1].replace(/^"|"$/g, '').trim(), context: ''});
    });
    if (sections) {
      L.forEach((line, i) => {
        if (!/^##\s+/.test(line)) return;
        let j = i + 1, body = [];
        while (j < L.length && !/^#{1,2}\s+/.test(L[j])) { body.push(L[j]); j++; }
        if (body.some((b) => /^\s*\[image:/.test(b))) return;
        const first = body.map((b) => b.trim()).filter(Boolean)[0] || '';
        slots.push({id: `ai-${post.platform}-${String(++n).padStart(2, '0')}`, platform: post.platform, kind: 'section', line: i, heading: line.replace(/^##\s+/, '').trim(), context: first.slice(0, 200), prompt: ''});
      });
      // threads, X and carousel posts: parts split by "---" lines. One slot per part with no picture.
      if (!L.some((l) => /^##\s+/.test(l)) && L.some((l) => l.trim() === '---')) {
        let start = 0;
        for (let i = 0; i <= L.length; i++) {
          if (i < L.length && L[i].trim() !== '---') continue;
          const body = L.slice(start, i);
          const text = body.map((b) => b.trim()).filter(Boolean);
          if (text.length && !body.some((b) => /^\s*\[image:/.test(b))) {
            let last = i - 1; while (last > start && !L[last].trim()) last--;
            slots.push({id: `ai-${post.platform}-${String(++n).padStart(2, '0')}`, platform: post.platform, kind: 'part', line: last, heading: text[0].slice(0, 60), context: text.join(' ').slice(0, 200), prompt: ''});
          }
          start = i + 1;
        }
      }
    }
  }
  return slots;
}

// pass 1: image-plan.json. The agent (or you) writes "prompt" for each slot: what to SEE, in plain words.
export function plan(runDir, {sections = false} = {}) {
  const f = path.join(runDir, 'image-plan.json');
  const old = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).slots || [] : [];
  const slots = findSlots(readRun(runDir), {sections}).map((s) => {
    const o = old.find((x) => x.id === s.id && x.platform === s.platform && x.kind === s.kind && (x.heading || '') === (s.heading || ''));
    const [w, h] = WRITER_SIZES[s.platform];
    return {...s, prompt: o?.prompt || s.prompt, size: `${w}x${h}`};
  });
  fs.writeFileSync(f, JSON.stringify({
    from: 'connect-ai-image', for: 'connect-ai-writer',
    how: 'Write "prompt" for every slot: one picture to SEE that fits the section (objects, place, light). No real people, no screenshots, no numbers, no words in the picture. Then run: connect-ai-image writer <run> --draw',
    slots,
  }, null, 2) + '\n');
  return {file: f, slots};
}

// pass 2: draw every slot that has a prompt, copy into source/files, write the markers back
export async function draw(runDir, {style = null, log = console.log, ...o} = {}) {
  const f = path.join(runDir, 'image-plan.json');
  if (!fs.existsSync(f)) throw new Error('no image-plan.json yet: run connect-ai-image writer <run> first');
  const slots = JSON.parse(fs.readFileSync(f, 'utf8')).slots.filter((s) => String(s.prompt || '').trim());
  for (const s of slots) if (!/^ai-[a-z]+-\d{2,3}$/.test(String(s.id)) || !WRITER_SIZES[s.platform] || !Number.isInteger(s.line)) throw new Error(`image-plan.json: slot "${s.id}" was changed by hand. Keep id, platform and line as the plan wrote them; change only "prompt".`);
  if (!slots.length) throw new Error('image-plan.json has no prompts yet. Write a "prompt" for each slot first.');
  const jobs = slots.map((s) => {
    const [w, h] = WRITER_SIZES[s.platform];
    return {id: s.id, subject: s.prompt, prompt: buildPrompt(s.prompt, style), guardText: s.prompt, platforms: [{key: s.platform, label: `writer ${s.platform}`, w, h, shape: shapeName(w, h)}]};
  });
  const r = await runJobs({...o, jobs, style, outDir: path.join(runDir, '_image'), title: `Pictures for ${path.basename(runDir)}`, log});
  const files = path.join(runDir, 'source', 'files');
  fs.mkdirSync(files, {recursive: true});
  const placed = [];
  for (const post of readRun(runDir)) {
    const mine = slots.filter((s) => s.platform === post.platform);
    if (!mine.length) continue;
    const bak = post.file.replace(/post\.md$/, 'post.before-image.md');
    if (!fs.existsSync(bak)) fs.copyFileSync(post.file, bak);
    const L = post.lines.slice();
    // bottom-up, so line numbers stay right
    for (const s of mine.slice().sort((a, b) => b.line - a.line)) {
      const out = r.ledger.outputs[`${s.id}::${s.platform}`];
      if (!out || out.status === 'fail') continue;
      const name = `${s.id}.jpg`;
      fs.copyFileSync(path.join(runDir, '_image', out.file), path.join(files, name));
      const alt = (s.heading || s.prompt).replace(/"/g, "'").slice(0, 60);
      const marker = `[image: file ${name} "${alt}"]`;
      if (L.some((l) => l.includes(`[image: file ${name} `))) continue;  // placed on an earlier run
      if (s.kind === 'part' && (L[s.line] || '').trim()) L.splice(s.line + 1, 0, '', marker);
      else if (s.kind === 'gen' && GEN.test(L[s.line] || '')) L[s.line] = marker;
      else if (s.kind === 'section' && /^##\s+/.test(L[s.line] || '')) {
        // after the section's first paragraph
        let j = s.line + 1;
        while (j < L.length && !L[j].trim()) j++;
        while (j < L.length && L[j].trim() && !/^#{1,2}\s+/.test(L[j])) j++;
        L.splice(j, 0, '', marker);
      } else continue;
      placed.push({platform: s.platform, id: s.id, file: path.join('source', 'files', name), marker, ai_generated: true, engine: r.ledger.drawings[out.drawing]?.engine, model: r.ledger.drawings[out.drawing]?.model});
    }
    fs.writeFileSync(post.file, L.join('\n'));
  }
  fs.writeFileSync(path.join(files, 'connect-ai-image.json'), JSON.stringify({from: 'connect-ai-image', made: new Date().toISOString(), note: 'AI-made pictures placed into post.md. The old post.md is kept as post.before-image.md. Run the writer build next.', placed}, null, 2) + '\n');
  return {...r, placed};
}
