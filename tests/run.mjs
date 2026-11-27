// npm test: no AI model, no network, no ComfyUI needed. Every check here runs on any computer.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
import {loadPlatforms, pick, workSize, shapeName} from '../lib/platforms.mjs';
import {guardPrompt, guardCharacter} from '../lib/guard.mjs';
import {info, hamming} from '../lib/img.mjs';
import {checkOne, nearDuplicates} from '../lib/checks.mjs';
import * as WF from '../lib/workflows.mjs';
import {findSlots} from '../lib/writer.mjs';
import {licenseNote, recommend} from '../lib/hf.mjs';
import {licenseFor} from '../lib/models.mjs';
import {buildPrompt, loadStyle, NO_TEXT} from '../lib/prompts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'caii-test-'));
let n = 0, bad = 0;
const t = async (name, fn) => { n++; try { await fn(); console.log('  ok   ' + name); } catch (e) { bad++; console.log('  FAIL ' + name + '\n       ' + (e.message || e)); } };

console.log('\n  connect-ai-image tests\n');

await t('platform sizes: every platform has a size and a shape', () => {
  const P = loadPlatforms();
  for (const k of ['naver_blog', 'threads', 'x', 'linkedin', 'instagram_feed', 'instagram_story', 'youtube_thumb', 'shorts']) assert.ok(P[k]?.w > 0 && P[k]?.h > 0, k);
  assert.equal(P.youtube_thumb.w, 1280); assert.equal(P.youtube_thumb.h, 720); assert.equal(P.youtube_thumb.noText, true);
  assert.equal(pick(P, 'all').length, Object.keys(P).length);
  assert.deepEqual(pick(P, '1200x800').map((p) => [p.w, p.h, p.shape]), [[1200, 800, '3:2']]);
  assert.throws(() => pick(P, 'myspace'));
});

await t('drawing sizes: about 1 MP, multiples of 16, right shape', () => {
  for (const s of ['3:2', '4:5', '16:9', '1.91:1', '1:1', '9:16']) {
    const {w, h} = workSize(s);
    assert.equal(w % 16, 0); assert.equal(h % 16, 0);
    assert.ok(w * h > 0.9e6 && w * h < 1.2e6, `${s} ${w}x${h}`);
  }
  assert.equal(shapeName(1080, 1920), '9:16');
});

await t('guard: blocks real people, fake proof and quoted words; warns on brands', () => {
  assert.equal(guardPrompt('a ceramic cup on a wooden table, morning light').ok, true);
  for (const p of ['a photo of Taylor Swift with our product', '유명 배우가 우리 제품을 든 사진', 'a screenshot of our dashboard with 10,000 sales', 'a poster that says "50% OFF"', 'nude woman on a beach']) assert.equal(guardPrompt(p).ok, false, p);
  assert.equal(guardPrompt('a poster that says "OPEN"', {text: 'OPEN'}).ok, true);
  const brand = guardPrompt('a bakery window in the style of Starbucks');
  assert.equal(brand.ok, true); assert.ok(brand.findings.some((f) => f.level === 'look'));
  assert.equal(guardCharacter({name: 'Seo-a', look: 'x'}).ok, false);
  assert.equal(guardCharacter({name: 'Seo-a', fictional: true, look: 'short black hair'}).ok, true);
});

await t('prompts: style sheet goes in, no-text line on by default', () => {
  const p = buildPrompt('a cup', loadStyle('connect-ai-lab'));
  assert.ok(p.startsWith('a cup')); assert.ok(p.includes(NO_TEXT));
  assert.ok(!buildPrompt('a sign', null, {text: 'OPEN'}).includes(NO_TEXT));
});

await t('checks: black, blank, wrong size and near-duplicates are caught', async () => {
  const black = path.join(tmp, 'black.png'), noise = path.join(tmp, 'noise.png'), noise2 = path.join(tmp, 'noise2.png');
  await sharp({create: {width: 320, height: 200, channels: 3, background: '#000'}}).png().toFile(black);
  const raw = Buffer.alloc(320 * 200 * 3); for (let i = 0; i < raw.length; i++) raw[i] = (i * 2654435761) >>> 24;
  await sharp(raw, {raw: {width: 320, height: 200, channels: 3}}).png().toFile(noise);
  await sharp(noise).modulate({brightness: 1.02}).png().toFile(noise2);
  const b = await info(black), a = await info(noise), a2 = await info(noise2);
  assert.ok(checkOne(b).some((f) => f.rule === 'blank' || f.rule === 'black'));
  assert.deepEqual(checkOne(a), []);
  assert.ok(checkOne(a, {w: 1080, h: 1350}).some((f) => f.rule === 'size'));
  assert.ok(hamming(a.dhash, a2.dhash) <= 6);
  assert.equal(nearDuplicates([{id: 'x', group: 1, dhash: a.dhash}, {id: 'y', group: 2, dhash: a2.dhash}]).length, 1);
  assert.equal(nearDuplicates([{id: 'x', group: 1, dhash: a.dhash}, {id: 'y', group: 1, dhash: a2.dhash}]).length, 0);
  const broken = path.join(tmp, 'broken.png'); fs.writeFileSync(broken, 'not a picture');
  assert.ok(checkOne(await info(broken)).some((f) => f.rule === 'broken'));
});

await t('workflow builder: FLUX.2 klein, Z-Image and SDXL graphs are valid on a ComfyUI 0.46 node list', () => {
  const oi = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', 'object_info.json'), 'utf8'));
  const fams = WF.families(WF.available(oi));
  assert.deepEqual(fams.map((f) => f.id).sort(), ['flux2', 'sdxl', 'zimage']);
  for (const f of fams) {
    const g = WF.build(f, {prompt: 'a cup', w: 1024, h: 1024, seed: 1});
    const v = WF.validate(g, oi);
    assert.ok(v.ok, f.id + ': ' + v.errors.join('; '));
    WF.save(g, path.join(tmp, `${f.id}.json`));
  }
  const flux = fams.find((f) => f.id === 'flux2');
  const g = WF.build(flux, {prompt: 'a cup', w: 1024, h: 1024, seed: 1, refs: ['ref.png']});
  assert.ok(Object.values(g).some((x) => x.class_type === 'ReferenceLatent'));
  const broken = WF.build(flux, {prompt: 'a cup', w: 1024, h: 1024, seed: 1});
  for (const x of Object.values(broken)) if (x.class_type === 'UNETLoader') x.inputs.unet_name = 'missing.safetensors';
  assert.equal(WF.validate(broken, oi).ok, false);
});

await t('licences: card tags read right; per-file notes', () => {
  assert.equal(licenseNote('apache-2.0').commercial, true);
  assert.equal(licenseNote('cc-by-nc-4.0').commercial, false);
  assert.equal(licenseNote('other').commercial, null);
  assert.match(licenseFor('comfy', 'flux-2-klein-4b.safetensors').license, /Apache/);
  assert.match(licenseFor('comfy', 'flux-2-klein-9b.safetensors').license, /Non-Commercial/);
});

await t('model picker: small computer gets small models, nothing that does not fit first', () => {
  const small = recommend({kind: 'apple', budgetGB: 11, ramGB: 16}, {});
  assert.ok(small.length >= 1); assert.ok(small[0].fits, small[0].id);
  const big = recommend({kind: 'nvidia', budgetGB: 24, ramGB: 64}, {have: ['flux-2-klein-4b.safetensors', 'qwen_3_4b.safetensors', 'flux2-vae.safetensors']});
  assert.equal(big[0].id, 'flux2-klein-4b'); assert.equal(big[0].ready, true);
});

await t('writer collab: [image: gen ...] lines, ## sections and --- parts without a picture become slots', () => {
  const posts = [
    {platform: 'naver', lines: ['# t', '', '## 하나', '', '글', '', '[image: frame 01:00]', '', '## 둘', '', '그림 없는 단락', '', '[image: gen a cup on a table]', '', '## 셋', '', '그림 없는 섹션']},
    {platform: 'threads', lines: ['첫 글', '', '[image: frame 00:10]', '---', '그림 없는 두 번째 글', '---', '셋째', '', '[image: quote "x"]']},
  ];
  const s = findSlots(posts, {sections: true});
  assert.deepEqual(s.map((x) => `${x.platform}:${x.kind}`), ['naver:gen', 'naver:section', 'threads:part']);
  assert.equal(s[0].prompt, 'a cup on a table');
  assert.equal(findSlots(posts).length, 1);
});

await t('demo: runs with no model and says what made each picture', async () => {
  const {demo} = await import('../lib/demo.mjs');
  const r = await demo({outDir: path.join(tmp, 'demo'), log: () => {}});
  const d = Object.values(r.ledger.drawings);
  assert.equal(d.length, 6);
  for (const x of d) { assert.equal(x.engine, 'replay of comfy'); assert.match(x.model, /klein/); assert.ok(x.madeOn); }
  assert.ok(Object.values(r.ledger.outputs).every((o) => o.status !== 'fail'));
  assert.ok(fs.existsSync(path.join(tmp, 'demo', 'contact_sheet.jpg')));
  const h = JSON.parse(fs.readFileSync(path.join(tmp, 'demo', 'handoff', 'images.json'), 'utf8'));
  assert.ok(JSON.stringify(h).includes('"ai_generated":true') || JSON.stringify(h).includes('"ai_generated": true'));
});

await t('install-skill: into a temp home, pinned runtime block, then remove', async () => {
  const {installSkill, removeSkill} = await import('../lib/install.mjs');
  const home = path.join(tmp, 'home'); fs.mkdirSync(path.join(home, '.claude'), {recursive: true});
  const env = {CONNECT_AI_HOME: path.join(home, '.connect-ai')};
  const list = installSkill({agent: 'claude', home, env, runtime: false, log: () => {}});
  const md = fs.readFileSync(path.join(list[0].dest, 'SKILL.md'), 'utf8');
  assert.ok(md.includes('connect-ai-image:runtime'));
  assert.ok(fs.existsSync(path.join(list[0].dest, 'assets', 'painter', 'chat-greet.gif')));
  removeSkill({agent: 'claude', home, env, log: () => {}});
  assert.ok(!fs.existsSync(list[0].dest));
});

await t('service: health answers, a real-person prompt is refused before any drawing', async () => {
  const {serve} = await import('../lib/serve.mjs');
  const server = await serve({port: 0, host: '127.0.0.1', outRoot: path.join(tmp, 'svc'), log: () => {}, comfyUrl: 'http://127.0.0.1:9'});
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await (await fetch(base + '/api/health')).json()).ok, true);
    assert.match(await (await fetch(base + '/')).text(), /AI Image Studio/);
    const r = await fetch(base + '/api/draw', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({prompt: 'a photo of a famous actor drinking coffee'})});
    assert.equal(r.status, 400);
    assert.equal((await fetch(base + '/out/../package.json')).status, 404);
    const st = await fetch(base + '/api/draw', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({prompt: 'a cup', style: '/etc/hosts'})});
    assert.equal(st.status, 400);
  } finally { server.close(); }
});

await t('workflow JSON opens in ComfyUI with readable node names', () => {
  const fam = {id: 'flux2', label: WF.FAMILIES.flux2.label, files: {unet: 'flux-2-klein-4b.safetensors', clip: 'qwen_3_4b.safetensors', vae: 'flux2-vae.safetensors'}, settings: {steps: 4, cfg: 1}};
  const g = WF.build(fam, {prompt: 'a cup', w: 1024, h: 1024, seed: 1});
  assert.match(g.unet._meta.title, /Model · FLUX\.2 \[klein\]/);
  assert.match(g.pos._meta.title, /Your sentence/);
  assert.ok(Object.values(g).every((n) => n._meta?.title?.startsWith('connect-ai-image · ')));
});

await t('contact sheet: a block wider than the sheet wraps at full height; restyle shows your picture first', async () => {
  const {contactSheet} = await import('../lib/sheet.mjs');
  const dir = path.join(tmp, 'sheet'); fs.mkdirSync(path.join(dir, '_work'), {recursive: true});
  const L = {title: 'wrap test', drawings: {}, outputs: {}};
  const sizes = [[966, 644], [1080, 1350], [1600, 900], [1200, 627], [1080, 1080], [1080, 1920], [1280, 720], [1080, 1920], [1080, 1350]];
  for (const [i, [w, h]] of sizes.entries()) {
    const f = `p${i}.jpg`;
    await sharp({create: {width: w, height: h, channels: 3, background: {r: 40 + i * 20, g: 90, b: 120}}}).jpeg().toFile(path.join(dir, f));
    L.outputs[`a::${i}`] = {job: 'a', drawing: 'a__d', file: f, label: `size ${i}`, w, h, status: 'ok'};
  }
  L.drawings['a__d'] = {job: 'a', kind: 'restyle', engine: 'comfy', seconds: 3, refs: ['before_me.jpg']};
  await sharp({create: {width: 600, height: 600, channels: 3, background: {r: 200, g: 180, b: 150}}}).jpeg().toFile(path.join(dir, '_work', 'before_me.jpg'));
  const out = await contactSheet(dir, L);
  const m = await sharp(out).metadata();
  assert.ok(m.width <= 2400, `sheet ${m.width} wide`);
  assert.ok(m.height > 900, 'nine sizes wrap onto more than one line');
});

await t('browser engine: CONNECT AI Browser makes a new space as the agent image with the plan; Ego Lite as before; never another space', async () => {
  const E = await import('../lib/engines/ego.mjs');
  const params = {site: {label: 'Local chat', url: 'http://127.0.0.1:1/', editor: '.ql-editor', signin: '^(sign in)$', answer: 'model-response'}, items: [{key: 'a', ask: 'x', out: path.join(tmp, 'a.png')}], space: '그림 직원 test', timeoutMs: 1000};
  const cab = E.script(params, {browser: 'cab'}), ego = E.script(params, {browser: 'ego'});
  const AF = Object.getPrototypeOf(async function () {}).constructor;
  for (const s of [cab, ego]) { assert.doesNotThrow(() => new AF(s)); assert.ok(!/claimTaskSpace|takeOverTaskSpace|listTaskSpaces/.test(s)); }
  assert.ok(cab.startsWith('// connect-ai-image on CONNECT AI Browser'));
  assert.match(cab, /await newTaskSpace\(P\.space\)/); assert.match(cab, /task\.plan\(\["Local chat 열기","그림: a"\]\)/); assert.match(cab, /await __print\(/);
  assert.match(ego, /await taskSpace\(P\.space\)/); assert.doesNotMatch(ego, /newTaskSpace|task\.plan/);
  // a fake signed-out site: the page is handed to you, nothing is typed, the space stays yours
  const calls = [];
  const page = {goto: async () => calls.push('goto'), waitForTimeout: async () => {}, evaluate: async () => ({signin: true, editor: false, url: 'http://127.0.0.1:1/'}), click: async () => calls.push('click'), keyboard: {type: async () => calls.push('type'), press: async () => calls.push('press')}, screenshot: async () => null, url: async () => ''};
  const task = {spaceId: 7, page: () => page, plan: async () => calls.push('plan'), step: async () => calls.push('step'), done: async () => calls.push('done'), handOff: async () => calls.push('handOff'), finish: async () => calls.push('finish')};
  let line = '';
  const proc = {stdout: {write: (x, cb) => { line += x; if (cb) cb(); return true; }}};
  await new AF('newTaskSpace', 'process', 'console', cab)(async () => task, proc, {log: () => {}});
  const r = JSON.parse(line.slice(line.indexOf('__CAIIMG_RESULT__') + 17));
  assert.equal(r.handedOff, true); assert.equal(r.results[0].status, 'logged-out');
  assert.ok(calls.includes('handOff') && !calls.includes('type') && !calls.includes('finish'), calls.join(','));
});

fs.rmSync(tmp, {recursive: true, force: true});
console.log(`\n  ${n - bad} of ${n} passed\n`);
process.exit(bad ? 1 : 0);
