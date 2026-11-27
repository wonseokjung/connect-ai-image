#!/usr/bin/env node
// connect-ai-image: the AI image employee. Free first: your own ComfyUI + FLUX.2 [klein] 4B (0 won, offline),
// or the image tool inside the coding agent you already pay for. Every size, checked, with a contact sheet.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {KIT, KIT_NAME, VERSION} from '../lib/name.mjs';
import {banner, gold, dimmed} from '../lib/banner.mjs';

process.removeAllListeners('warning');
process.on('warning', (w) => { if (w.name !== 'ExperimentalWarning') console.error(w.message); });

const argv = process.argv.slice(2).flatMap((a) => (/^--[\w-]+=/.test(a) ? [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)] : [a]));
const VALUE_FLAGS = ['for', 'style', 'text', 'n', 'engine', 'out', 'seed', 'steps', 'comfy-url', 'scenes', 'scenes-file', 'agent', 'dir', 'title', 'id', 'site', 'model', 'comfy-dir', 'port', 'host', 'run', 'w', 'h'];
const flag = (n) => argv.includes('--' + n);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i >= 0 && argv[i + 1] != null && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const pos = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && VALUE_FLAGS.includes(argv[i - 1].slice(2))));
const cmd = flag('help') || argv.includes('-h') ? 'help' : flag('version') || argv.includes('-v') ? 'version' : pos[0] || 'help';
const log = (...a) => console.log(...a);
const q = (f) => (/^[\w@%+=:,./-]+$/.test(f) ? f : JSON.stringify(f));
const show = (f) => { const r = path.relative(process.cwd(), f); return q(r.startsWith('..') || !r ? f : r); };

function hello() {
  log(banner());
  log('  Your AI image employee. ' + gold('One sentence in, every size out, checked.') + dimmed('  한 문장이면 플랫폼마다 그림이 나와요, 무료로'));
  log('');
}
function openFile(f) {
  if (!f || flag('no-open') || process.env.CI || !process.stdout.isTTY) return;
  const [c, a] = process.platform === 'darwin' ? ['open', [f]] : process.platform === 'win32' ? ['explorer.exe', [f]] : ['xdg-open', [f]];
  try { const p = spawn(c, a, {stdio: 'ignore', detached: true}); p.on('error', () => {}); p.unref(); } catch {}
}
const today = () => new Date().toLocaleDateString('sv-SE');

const HELP = `
  npx ${KIT_NAME} doctor [--comfy-url URL] [--bench]   what is ready: ComfyUI, the model files and their licence, your agents
  npx ${KIT_NAME} demo                                 the whole flow on pictures we drew earlier (no model needed, says so)
  npx ${KIT_NAME} draw "what to draw" --for naver_blog,threads,instagram_feed [--style connect-ai-lab] [--n 2] [--text "your words"]
  npx ${KIT_NAME} series items.txt --style gold-hour-cafe --for instagram_feed,threads [--anchor]
                                             one style sheet -> many pictures that look like one set
  npx ${KIT_NAME} character barista.json --scenes "opening the cafe; pouring latte art" --for instagram_feed
                                             a made-up character: a reference sheet first, then every scene from it
  npx ${KIT_NAME} restyle photo.jpg --style paper-cut                  your picture in another look, same layout
  npx ${KIT_NAME} resize photo.jpg --for shorts,x [--extend | --contain] other sizes: crop (code, no AI), or --extend: AI redraws the same scene in the new shape (close, not pixel-exact)
  npx ${KIT_NAME} check <run folder or pictures> [--for youtube_thumb]  size, empty/black/broken, near-duplicates
  npx ${KIT_NAME} models [search words]             your computer, 3 recommended models, live Hugging Face list with licences
  npx ${KIT_NAME} models get <id> --comfy-dir <ComfyUI folder> [--yes]   show sizes and source; downloads only with --yes
  npx ${KIT_NAME} workflow [--model flux2|zimage|sdxl] [--test]  build the ComfyUI workflow, check it on your ComfyUI, save the JSON
  npx ${KIT_NAME} writer <connect-ai-writer run> [--sections] [--draw]   pictures for a writer post: plan, then draw and place
  npx ${KIT_NAME} hook --out {out} --w {w} --h {h}      for connect-ai-writer imageHook: prompt on stdin, one PNG out
  npx ${KIT_NAME} serve [--port 8787]                  AI Image Studio: a small local web service (one page, one endpoint)
  npx ${KIT_NAME} sheet <run folder>                   make the contact sheet again
  npx ${KIT_NAME} guard "a prompt"                     what the guard would stop, without drawing
  npx ${KIT_NAME} platforms | styles                   the sizes and the style sheets
  npx ${KIT_NAME} install-skill [--agent claude|codex|antigravity|cursor] [--dry-run]   teach your agent (uninstall-skill to remove)

  --engine comfy   (default) your ComfyUI + FLUX.2 [klein] 4B, 0 won. --comfy-url http://127.0.0.1:8188 (or env COMFY_URL)
  --engine agent   your coding agent draws with its own image tool: run once, the agent draws _agent/jobs.json, run again
  --engine browser image sites you are signed in to in CONNECT AI Browser, or Ego Lite (--site gemini | chatgpt; --engine ego is the same).
                   You sign in; a few pictures per run. CONNECT_AI_BROWSER=cab|ego picks the browser
  --model          comfy model family or file: flux2 (default if present), zimage, sdxl
  --out <folder>   run folder (default out/<date>_<name>/). --seed N, --steps N, --no-open

  Results: out/<date>_<name>/ with one folder per platform, contact_sheet.jpg, report.md, index.html, handoff/images.json.
  Never draws a real, named person, fake screenshots or fake numbers. Words in a picture only from --text. Nothing is posted.
`;

// models get <id>: shows the files, sizes and the official repo, and downloads only after --yes
async function getModel(H, comfy) {
  const id = pos[2];
  const c = H.CATALOG.models.find((x) => x.id === id);
  if (!c) throw new Error(`models get <id>: one of ${H.CATALOG.models.filter((x) => x.files.length).map((x) => x.id).join(', ')}`);
  if (!H.CATALOG.officialOwners.includes(c.repo.split('/')[0])) throw new Error(`${c.repo} is not on the official list`);
  const dir = opt('comfy-dir');
  if (!dir || !fs.existsSync(path.join(dir, 'models'))) throw new Error('--comfy-dir <your ComfyUI folder> (the one that has models/ inside)');
  const live = await H.repoInfo(c.repo);
  log(`  ${c.name} from huggingface.co/${c.repo}  ·  licence ${live?.license || c.license}${live?.gated ? ' · gated: accept the terms on Hugging Face first' : ''}`);
  let total = 0;
  for (const f of c.files) {
    const dest = path.join(dir, 'models', f.dir, f.file);
    const have = fs.existsSync(dest) && fs.statSync(dest).size === f.bytes;
    if (!have) total += f.bytes;
    log(`     ${have ? 'have' : 'get '}  ${f.dir}/${f.file}  ${(f.bytes / 1e9).toFixed(2)} GB`);
  }
  log(`  to download: ${(total / 1e9).toFixed(2)} GB`);
  if (!total) return log('  Everything is there. Restart ComfyUI if it was running, then: npx connect-ai-image doctor');
  if (!flag('yes')) return log(dimmed('  Nothing downloaded. Add --yes to download these files.'));
  for (const f of c.files) {
    const dest = path.join(dir, 'models', f.dir, f.file);
    if (fs.existsSync(dest) && fs.statSync(dest).size === f.bytes) continue;
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    log(`  downloading ${f.file} ...`);
    const r = await fetch(`https://huggingface.co/${c.repo}/resolve/main/${f.path}`);
    if (!r.ok) throw new Error(`download failed: ${r.status}`);
    const {Readable} = await import('node:stream');
    const {pipeline} = await import('node:stream/promises');
    const part = `${dest}.${process.pid}.part`;
    await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(part, {flags: 'wx'}));
    if (fs.statSync(part).size !== f.bytes) throw new Error(`${f.file}: size does not match, kept as ${path.basename(part)}`);
    fs.renameSync(part, dest);
  }
  log('  Done. Restart ComfyUI, then: npx connect-ai-image doctor --bench');
}

async function main() {
  if (cmd === 'version') return log(VERSION);
  if (cmd === 'help') { hello(); log(HELP); return; }
  const {loadPlatforms, pick} = await import('../lib/platforms.mjs');
  const platforms = loadPlatforms();
  const {loadStyle, listStyles, slug, buildPrompt} = await import('../lib/prompts.mjs');
  const common = () => ({engine: opt('engine', 'comfy'), comfyUrl: opt('comfy-url'), model: opt('model'), site: opt('site', 'gemini'), seed: opt('seed'), steps: opt('steps') ? Number(opt('steps')) : undefined, log});
  const outFor = (name) => path.resolve(opt('out') || path.join('out', `${today()}_${slug(name).slice(0, 40) || 'images'}`));
  const finish = (r) => {
    const outs = Object.values(r.ledger.outputs);
    const fails = outs.filter((o) => o.status === 'fail').length, looks = outs.filter((o) => o.status === 'look').length;
    log('');
    for (const [k, d] of Object.entries(r.ledger.drawings)) log(`  ${k.padEnd(36)} ${d.engine}${d.model ? ' · ' + d.model : ''}${d.seconds != null ? ` · ${d.seconds.toFixed(1)} s` : ''}${(d.findings || []).length ? dimmed('  ' + d.findings.map((f) => f.message).join('; ')) : ''}`);
    log('');
    log(`  ${outs.length} file(s)  ${!outs.length ? 'nothing drawn yet' : fails ? `${fails} failed a check` : gold('checks passed')}${looks ? dimmed(`, ${looks} to look at once`) : ''}${r.pending.length ? `, ${r.pending.length} waiting${r.pending[0].waiting === 'ego' ? ` on ${r.pending[0].site}` : ' for your agent'}` : ''}`);
    log(`  folder   ${show(r.outDir)}`);
    if (r.sheet) log(`  sheet    ${show(r.sheet)}`);
    log(`  report   ${show(r.report)}`);
    log(`  hand-off ${show(path.join(r.outDir, 'handoff', 'images.json'))}  (for connect-ai-writer and connect-ai-marketer; nothing is posted)`);
    const egoWait = r.pending.length && r.pending[0].waiting === 'ego';
    if (egoWait && r.ledger.ego?.at(-1)?.handedOff) log(dimmed(`  ${r.ledger.ego.at(-1).browser || '브라우저'} 에서 직접 로그인한 다음, 같은 명령을 한 번 더 돌려 주세요. 비밀번호는 우리가 절대 치지 않아요.`));
    else if (egoWait) log(dimmed(`  사이트가 그림을 안 줬어요(report.md 에 사이트가 한 말이 있어요). 잠시 뒤 같은 명령을 다시 돌리거나 --engine comfy 로 그려 주세요.`));
    else if (r.pending.length) log(dimmed(`  에이전트 차례예요: ${show(path.join(r.outDir, '_agent', 'jobs.json'))} 를 읽고 그림마다 image.png 로 저장한 뒤, 같은 명령을 한 번 더 돌려 주세요.`));
    else log(fails ? dimmed('  빨간 그림은 쓰지 마세요. 같은 명령을 다시 돌리면 그 그림만 새로 그려요.') : dimmed('  다 됐어요. 시트를 한번 보세요. 올리는 건 직접 보신 다음에만 해요.'));
    openFile(r.sheet || path.join(r.outDir, 'index.html'));
  };
  const J = await import('../lib/jobs.mjs');

  switch (cmd) {
    case 'doctor': {
      hello();
      const {doctor} = await import('../lib/doctor.mjs');
      await doctor({comfyUrl: opt('comfy-url'), bench: flag('bench'), model: opt('model')});
      return;
    }
    case 'platforms': {
      for (const p of Object.values(platforms)) log(`  ${p.key.padEnd(18)} ${String(p.w + 'x' + p.h).padEnd(10)} ${p.shape.padEnd(7)} ${p.verified ? 'official' : dimmed('check the platform')}  ${dimmed(p.label)}`);
      return;
    }
    case 'styles': {
      for (const s of listStyles()) { const st = loadStyle(s); log(`  ${s.padEnd(18)} ${st.about || st.look}`); }
      log(dimmed('  Your own: copy a file from styles/ and pass --style my-style.json'));
      return;
    }
    case 'guard': {
      const {guardPrompt} = await import('../lib/guard.mjs');
      const g = guardPrompt(pos.slice(1).join(' '), {text: opt('text', '')});
      if (!g.findings.length) log('  ok: nothing to stop');
      for (const f of g.findings) log(`  ${f.level === 'block' ? 'STOP' : 'LOOK'}  ${f.message}  ${dimmed(f.fix)}`);
      process.exitCode = g.ok ? 0 : 2;
      return;
    }
    case 'draw': {
      const subject = pos.slice(1).join(' ');
      if (!subject) throw new Error('Say what to draw: npx connect-ai-image draw "a cup of coffee on a wooden table" --for threads');
      hello();
      const style = loadStyle(opt('style'));
      return finish(await J.draw({subject, platforms: pick(platforms, opt('for')), style, text: opt('text', ''), n: Number(opt('n', '1')), id: opt('id'), outDir: outFor(opt('title') || subject), title: opt('title'), ...common()}));
    }
    case 'series': {
      const items = pos[1];
      if (!items) throw new Error('Give a list: npx connect-ai-image series items.txt --style gold-hour-cafe (one line per picture: "id | what to draw")');
      hello();
      const style = loadStyle(opt('style'));
      if (!style) throw new Error('series needs --style (one style sheet for the whole set). See: npx connect-ai-image styles');
      return finish(await J.series({items, platforms: pick(platforms, opt('for', 'instagram_feed')), style, anchor: flag('anchor'), outDir: outFor(opt('title') || `${style.name}-series`), title: opt('title'), ...common()}));
    }
    case 'character': {
      const file = pos[1];
      if (!file) throw new Error('Give a character file: npx connect-ai-image character examples/characters/barista.json --scenes "..."');
      const scenes = (opt('scenes-file') ? fs.readFileSync(opt('scenes-file'), 'utf8').split(/\r?\n/) : String(opt('scenes', '')).split(';')).map((s) => s.trim()).filter((s) => s && !s.startsWith('#'));
      if (!scenes.length) throw new Error('Give scenes: --scenes "opening the cafe; pouring latte art" (or --scenes-file scenes.txt, one per line)');
      hello();
      const ch = JSON.parse(fs.readFileSync(file, 'utf8'));
      return finish(await J.character({file: ch, scenes, platforms: pick(platforms, opt('for', 'instagram_feed')), style: loadStyle(opt('style')), outDir: outFor(opt('title') || `${ch.name || 'character'}-character`), title: opt('title'), ...common()}));
    }
    case 'restyle': {
      const image = pos[1];
      if (!image || !fs.existsSync(image)) throw new Error('Give your picture: npx connect-ai-image restyle photo.jpg --style paper-cut');
      hello();
      return finish(await J.restyle({image, platforms: opt('for') ? pick(platforms, opt('for')) : null, style: loadStyle(opt('style')), outDir: outFor(opt('title') || `restyle-${path.basename(image)}`), title: opt('title'), ...common()}));
    }
    case 'resize': {
      const image = pos[1];
      if (!image || !fs.existsSync(image)) throw new Error('Give your picture: npx connect-ai-image resize photo.jpg --for shorts,x [--extend]');
      hello();
      return finish(await J.resize({image, platforms: pick(platforms, opt('for', 'threads,x,shorts')), extend: flag('extend'), contain: flag('contain'), outDir: outFor(opt('title') || `resize-${path.basename(image)}`), title: opt('title'), ...common()}));
    }
    case 'check': {
      const {checkFiles} = await import('../lib/checks.mjs');
      const target = pos[1] || '.';
      let files = [];
      if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
        const walk = (d) => fs.readdirSync(d, {withFileTypes: true}).flatMap((e) => e.isDirectory() ? (['_agent', '_work', 'node_modules', 'handoff', 'drawings', '_ego', '_image'].includes(e.name) ? [] : walk(path.join(d, e.name))) : /\.(png|jpe?g|webp)$/i.test(e.name) && e.name !== 'contact_sheet.jpg' ? [path.join(d, e.name)] : []);
        files = walk(target);
      } else files = pos.slice(1);
      if (!files.length) throw new Error('No pictures found.');
      const want = opt('for') ? pick(platforms, opt('for'))[0] : null;
      // in a run folder, sizes cut from the same drawing are meant to look alike: do not call them near-duplicates
      let groupOf = null;
      const rj = fs.existsSync(target) && fs.statSync(target).isDirectory() && path.join(target, 'results.json');
      if (rj && fs.existsSync(rj)) { try { const R = JSON.parse(fs.readFileSync(rj, 'utf8')); const m = new Map(Object.values(R.outputs || {}).map((o) => [path.resolve(target, o.file), o.drawing])); groupOf = (f) => m.get(path.resolve(f)); } catch {} }
      const rows = await checkFiles(files, {want: want || ((f) => platforms[path.basename(path.dirname(f))] || null), groupOf});
      let bad = 0;
      for (const r of rows) {
        const fail = r.findings.some((f) => f.level === 'fail');
        bad += fail;
        log(`  ${fail ? 'FAIL' : r.findings.length ? 'LOOK' : 'ok  '} ${show(r.file)}  ${r.info.ok ? `${r.info.w}x${r.info.h}` : ''}  ${dimmed(r.findings.map((f) => f.message).join('; '))}`);
      }
      log(`  ${rows.length} picture(s), ${bad} failed`);
      process.exitCode = bad ? 1 : 0;
      return;
    }
    case 'hook': {
      // connect-ai-writer's imageHook: the prompt comes in on stdin, one PNG goes to --out at --w x --h
      const out = opt('out'), w = Number(opt('w')), h = Number(opt('h'));
      if (!out || !(w > 0) || !(h > 0)) throw new Error('hook --out {out} --w {w} --h {h}   (prompt on stdin). Put this in connect-ai-writer imageHook.command');
      let prompt = '';
      for await (const c of process.stdin) prompt += c;
      prompt = prompt.trim();
      if (!prompt) throw new Error('no prompt on stdin');
      const {shapeName} = await import('../lib/platforms.mjs');
      const {runJobs} = await import('../lib/run.mjs');
      const sharp = (await import('sharp')).default;
      const style = loadStyle(opt('style'));
      // one folder per call, so an older picture can never answer for this one
      const dir = path.join(path.dirname(path.resolve(out)), '_connect-ai-image', `${Date.now()}_${process.pid}`);
      const id = slug(prompt).slice(0, 40) || 'picture';
      const r = await runJobs({...common(), log: (...a) => console.error(...a), jobs: [{id, subject: prompt, prompt: buildPrompt(prompt, style), guardText: prompt, platforms: [{key: 'hook', label: 'writer', w, h, shape: shapeName(w, h)}]}], style, outDir: dir, title: 'connect-ai-writer image hook'});
      if (r.ledger.blocked?.[id]) throw new Error('the guard stopped this prompt, no picture made: ' + JSON.stringify(r.ledger.blocked[id]).slice(0, 300));
      const o = Object.values(r.ledger.outputs).find((x) => x.job === id && x.platform === 'hook' && x.w === w && x.h === h);
      if (!o || o.status === 'fail') throw new Error('no picture made (see ' + path.join(dir, 'report.md') + ')');
      await sharp(path.join(dir, o.file)).png().toFile(path.resolve(out));
      console.error(`  ${path.basename(out)}  ${w}x${h}  ${r.ledger.drawings[o.drawing].engine} · ${r.ledger.drawings[o.drawing].model}`);
      return;
    }
    case 'serve': {
      hello();
      if (opt('host') && opt('host') !== '127.0.0.1') log(dimmed('  --host ' + opt('host') + ': other computers on your network can use it. Only do this on a network you trust.'));
      const {serve} = await import('../lib/serve.mjs');
      await serve({port: Number(opt('port', '8787')), host: opt('host', '127.0.0.1'), outRoot: path.resolve(opt('out') || path.join('out', 'service')), ...common()});
      return;
    }
    case 'writer': {
      const run = pos[1];
      if (!run) throw new Error('Give a connect-ai-writer run folder: npx connect-ai-image writer out/2026-11-27_my-post [--sections] [--draw]');
      const W = await import('../lib/writer.mjs');
      hello();
      if (!flag('draw')) {
        const p = W.plan(path.resolve(run), {sections: flag('sections')});
        for (const s of p.slots) log(`  ${s.id.padEnd(18)} ${s.kind.padEnd(8)} ${s.size.padEnd(10)} ${s.prompt ? gold('prompt ok') : dimmed('needs a prompt')}  ${dimmed((s.heading || s.marker || '').slice(0, 60))}`);
        log('');
        log(`  ${p.slots.length} picture slot(s). Plan: ${show(p.file)}`);
        log(dimmed(p.slots.some((s) => !s.prompt) ? '  각 칸에 "prompt"(무엇이 보이는 그림인지)를 쓴 다음 --draw 로 다시 돌려 주세요.' : '  다음: 같은 명령에 --draw'));
        return;
      }
      const r = await W.draw(path.resolve(run), {style: loadStyle(opt('style')), ...common()});
      finish(r);
      for (const p of r.placed) log(`  ${p.platform.padEnd(10)} ${p.marker}`);
      log(dimmed(`  post.md 에 그림 줄을 넣었어요(원본은 post.before-image.md). 이제 AI 글쓰기 직원으로 build 를 돌리면 미리보기에 들어가요.`));
      return;
    }
    case 'models': {
      const {machine, describe} = await import('../lib/machine.mjs');
      const H = await import('../lib/hf.mjs');
      const comfy = await import('../lib/engines/comfy.mjs');
      hello();
      const m = machine();
      log('  당신의 컴퓨터는? / Your computer');
      for (const l of describe(m)) log('       ' + l);
      log('');
      if (pos[1] === 'get') return getModel(H, comfy);
      let have = [];
      if (await comfy.alive(opt('comfy-url'))) have = (await comfy.models(opt('comfy-url'))).families.flatMap((f) => Object.values(f.files).filter(Boolean));
      log(`  Recommended for this computer (about ${m.budgetGB} GB for drawing):`);
      for (const [i, r] of H.recommend(m, {have}).entries()) {
        log(`  ${i + 1}. ${gold(r.name)}  ${r.license}${r.commercial ? ' (commercial OK)' : ''}  ·  ${r.ready ? 'already on your ComfyUI' : `${r.downloadGB} GB download`}  ·  ${r.speed}`);
        log(dimmed(`     ${r.reason}`));
        if (!r.ready && r.files.length) log(dimmed(`     get it: npx ${KIT_NAME} models get ${r.id} --comfy-dir <your ComfyUI folder>`));
      }
      log('');
      const live = await H.search({query: pos[1] || '', limit: 20});
      if (!live.length) log(dimmed('  (Hugging Face search did not answer: offline? The list above is from the built-in catalog.)'));
      else {
        log(`  Hugging Face now, text-to-image by downloads${pos[1] ? ` matching "${pos[1]}"` : ''} (licence from each card's tag):`);
        for (const x of live.slice(0, 12)) log(`     ${x.id.padEnd(48)} ${String(x.license).padEnd(22)} ${x.commercial === true ? 'commercial OK' : x.commercial === false ? 'non-commercial' : 'read the licence'}${x.gated ? ' · gated' : ''}${x.known ? gold('  · workflow builder knows it') : ''}`);
      }
      return;
    }
    case 'workflow': {
      const comfy = await import('../lib/engines/comfy.mjs');
      const WF = await import('../lib/workflows.mjs');
      hello();
      if (!(await comfy.alive(opt('comfy-url')))) throw new Error('ComfyUI is not answering. Start it, or pass --comfy-url.');
      const fam = await comfy.choose(opt('comfy-url'), opt('model'));
      const g = WF.build(fam, {prompt: pos.slice(1).join(' ') || 'a ceramic coffee cup on a wooden table, morning window light, photograph. No text.', w: 1024, h: 1024, seed: 7});
      const v = WF.validate(g, await comfy.objectInfo(opt('comfy-url')));
      log(`  ${fam.label}: ${Object.values(fam.files).join(' + ')}  ·  ${Object.keys(g).length} nodes  ·  ${v.ok ? gold('valid on this ComfyUI') : 'NOT valid: ' + v.errors.join('; ')}`);
      const out = path.resolve(opt('out') || path.join('out', 'workflows', `${fam.id}.json`));
      WF.save(g, out);
      log(`  saved    ${show(out)}   (drag this file onto the ComfyUI page to see it as a graph)`);
      if (flag('test') && v.ok) {
        const r = await comfy.generate({prompt: g.pos.inputs.text, w: 1024, h: 1024, seed: 7, url: opt('comfy-url'), tag: `workflow_${fam.id}`, model: fam.id});
        const img = out.replace(/\.json$/, '.png');
        fs.writeFileSync(img, r.buf);
        log(`  test     ${r.seconds.toFixed(1)} s  ${show(img)}`);
      }
      return;
    }
    case 'sheet': {
      const dir = path.resolve(pos[1] || '.');
      const {ledger} = await import('../lib/run.mjs');
      const {contactSheet} = await import('../lib/sheet.mjs');
      const L = ledger(dir);
      if (!Object.keys(L.outputs).length) throw new Error(`No results.json with pictures in ${dir}`);
      const f = await contactSheet(dir, L);
      log(`  sheet    ${show(f)}`);
      openFile(f);
      return;
    }
    case 'demo': {
      hello();
      const {demo} = await import('../lib/demo.mjs');
      const r = await demo({outDir: path.resolve(opt('out') || path.join('out', 'demo')), log});
      finish(r);
      log('');
      log('  ' + gold('No AI model ran in this demo.') + ' The pictures were drawn earlier with the comfy engine (FLUX.2 [klein] 4B) and are replayed here;');
      log('  each one says its engine, model and drawing time in report.md. Sizes, checks, the guard, the sheet and the hand-off ran now.');
      log(dimmed('  데모는 모델 없이 돌아요. 그림은 미리 comfy 엔진으로 그린 것이고, 어떤 엔진이 몇 초에 그렸는지 report.md 에 다 적혀 있어요.'));
      log(dimmed(`  내 컴퓨터에서 직접 그리려면: npx ${KIT_NAME} doctor`));
      return;
    }
    case 'install-skill': {
      const {installSkill} = await import('../lib/install.mjs');
      hello();
      installSkill({agent: opt('agent', 'all'), dir: opt('dir'), project: flag('project'), dryRun: flag('dry-run'), runtime: !flag('no-runtime')});
      log('');
      log('  Done. Open a new chat in your agent and say: "블로그 대표 그림 그려 줘" or "draw a picture for my Threads post".');
      return;
    }
    case 'uninstall-skill': {
      const {removeSkill} = await import('../lib/install.mjs');
      removeSkill({agent: opt('agent', 'all'), dir: opt('dir'), project: flag('project'), dryRun: flag('dry-run')});
      return;
    }
    default:
      throw new Error(`unknown command "${cmd}". Try: npx ${KIT_NAME} help`);
  }
}

main().catch((e) => { console.error('\n  ' + (e?.message || e)); process.exitCode = 1; });
