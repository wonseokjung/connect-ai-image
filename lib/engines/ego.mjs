// engine "ego" (also called "browser"): the image sites you are already signed in to, in your own browser: Gemini app, ChatGPT.
// The browser: CONNECT AI Browser (`cab`, ours) first, Ego Lite (`ego-browser`) when cab is not here; CONNECT_AI_BROWSER=cab|ego
// picks one (lib/browser.mjs). Same bridge as connect-ai-writer and connect-ai-marketer:
// we write one script and pipe it to `cab nodejs` / `ego-browser nodejs`. In CONNECT AI Browser the kit works as the agent
// "image" and the plan panel shows each picture. One NEW task space per run, only our own tab, closed at the end.
// Signed out: the page is handed to you (task.handOff) and the run stops; you sign in yourself, then run the same command
// again. Never a password.
import fs from 'node:fs';
import path from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {KIT} from '../name.mjs';
import {NO_TEXT} from '../prompts.mjs';
import * as B from '../browser.mjs';  // the ask already says no text; sites answered the long no-text line with an error in our tests

export const name = 'ego';
const MARK = '__CAIIMG_RESULT__';
export const AGENT = 'image';
const CAB_FIRST = '// connect-ai-image on CONNECT AI Browser';
export const SITES = (() => { const s = JSON.parse(fs.readFileSync(path.join(KIT, 'sites.json'), 'utf8')); delete s._about; return s; })();

export function egoReady() {
  try {
    const r = spawnSync(process.platform === 'win32' ? 'ego-browser.cmd' : 'ego-browser', ['--version'], {encoding: 'utf8', timeout: 15000, shell: process.platform === 'win32', windowsHide: true});
    return !r.error && r.status === 0 ? ((r.stdout || '') + (r.stderr || '')).trim().split('\n')[0].trim() || 'installed' : null;
  } catch { return null; }
}

// which browser draws: CONNECT_AI_BROWSER, else CONNECT AI Browser when it is installed, else Ego Lite
let CFG = {};
export const useConfig = (cfg = {}) => { CFG = cfg || {}; };
let egoHere;
export const browser = (cfg = CFG) => B.choose({config: cfg, egoInstalled: () => (egoHere === undefined ? (egoHere = !!egoReady()) : egoHere)}).browser;
export const label = (which = browser()) => B.LABEL[which];
// what the doctor shows: the chosen browser and whether it is here
export function browserReady(which = browser()) {
  if (which === 'ego') return egoReady();
  const c = B.findCab({cabPath: CFG.cabPath});
  return c ? `CONNECT AI Browser (${c.how})` : null;
}

// the script that runs inside the browser's Node. P = {site, items: [{key, prompt, shape, out}], space, timeoutMs}
const BODY = String.raw`
const fs = await import('node:fs/promises');
const S = P.site;
const task = await __SPACE__(P.space);
const page = __PAGE__;
const step = __STEP__;
__PLAN__
const results = [];
let handedOff = false;
const say = (...a) => console.log('[image]', ...a);
try {
  await step(S.label + ' 열기');
  await page.goto(S.url, {timeout: 45000});
  await page.waitForTimeout(4000);
  const state = await page.evaluate((s) => {
    const re = new RegExp(s.signin, 'i');
    const signin = [...document.querySelectorAll('a,button')].some((b) => re.test((b.innerText || '').trim()) && b.offsetParent);
    return {signin, editor: !!document.querySelector(s.editor), url: location.href};
  }, S);
  if (state.signin || !state.editor) {
    say('signed out of', S.label, '- handing the page to you');
    await task.handOff();
    handedOff = true;
    results.push({status: 'logged-out', url: state.url});
  } else {
    for (const it of P.items) {
      await step('그림: ' + it.key);
      say('asking', S.label, 'for', it.key);
      if (P.items.indexOf(it) > 0) { await page.goto(S.url, {timeout: 45000}); await page.waitForTimeout(3000); }
      for (let i = 0; i < 20 && !(await page.evaluate((s) => !!document.querySelector(s), S.editor)); i++) await page.waitForTimeout(500);
      const before = await page.evaluate(() => [...document.images].map((i) => i.currentSrc || i.src));
      await page.click(S.editor, {label: 'Open the prompt box'});
      await page.keyboard.type(it.ask, {delay: 4});
      await page.waitForTimeout(500);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(2000);
      // still in the box? the site did not take Enter as send: press it once more
      if (await page.evaluate((s) => (document.querySelector(s)?.innerText || '').trim().length > 20, S.editor)) { await page.keyboard.press('Enter'); await page.waitForTimeout(1500); }
      const t0 = Date.now();
      let src = null;
      while (Date.now() - t0 < P.timeoutMs) {
        await page.waitForTimeout(2500);
        const hit = await page.evaluate((b) => {
          const old = new Set(b.before);
          const answer = [...document.querySelectorAll(b.answer)].pop();
          const pool = answer ? [...answer.querySelectorAll('img')] : [...document.images];
          const imgs = pool.filter((i) => !old.has(i.currentSrc || i.src) && i.complete && i.naturalWidth >= 400 && i.naturalHeight >= 400);
          imgs.sort((x, y) => y.naturalWidth * y.naturalHeight - x.naturalWidth * x.naturalHeight);
          return imgs[0] ? (imgs[0].currentSrc || imgs[0].src) : null;
        }, {before, answer: S.answer || 'model-response, [data-message-author-role="assistant"]'});
        if (hit) { src = hit; await page.waitForTimeout(3000); break; }
        // the site answered in words with an error and no picture: one new chat, once, then give up early
        const said = await page.evaluate(() => { const r = [...document.querySelectorAll('model-response, [data-message-author-role="assistant"]')].pop(); return (r?.innerText || '').trim().slice(0, 240); });
        if (/encountering an error|something went wrong|try something else|can't (help|create|generate)|cannot (create|generate)|오류|다시 시도/i.test(said) && Date.now() - t0 > 8000) {
          if (it.retried) { results.push({key: it.key, status: 'site-error', said, chat: await page.url(), seconds: (Date.now() - t0) / 1000}); src = 'skip'; break; }
          it.retried = true;
          say(S.label, 'answered with an error, one new chat');
          await page.waitForTimeout(8000);
          await page.goto(S.url, {timeout: 45000}); await page.waitForTimeout(3500);
          await page.click(S.editor, {label: 'Open the prompt box'});
          await page.keyboard.type(it.ask, {delay: 4}); await page.waitForTimeout(500); await page.keyboard.press('Enter');
        }
      }
      if (src === 'skip') continue;
      if (!src) {
        const said = await page.evaluate(() => { const r = [...document.querySelectorAll('model-response, [data-message-author-role="assistant"]')].pop(); return (r?.innerText || '').trim().slice(0, 240); });
        results.push({key: it.key, status: 'no-image', said, chat: await page.url(), seconds: (Date.now() - t0) / 1000}); continue;
      }
      const data = await page.evaluate(async (u) => {
        try {
          const r = await fetch(u, {credentials: 'include'});
          if (!r.ok) return {error: 'http ' + r.status};
          const b = new Uint8Array(await r.arrayBuffer());
          let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
          return {b64: btoa(s), type: r.headers.get('content-type')};
        } catch (e) {
          // a blob or cross-site picture: copy it from the page through a canvas
          const img = [...document.images].find((i) => (i.currentSrc || i.src) === u);
          try { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); return {b64: c.toDataURL('image/png').split(',')[1], type: 'image/png', via: 'canvas'}; } catch (e2) { return {error: String(e2.message || e2)}; }
        }
      }, src);
      if (data.error) { results.push({key: it.key, status: 'no-download', error: data.error, seconds: (Date.now() - t0) / 1000}); continue; }
      await fs.writeFile(it.out, Buffer.from(data.b64, 'base64'));
      results.push({key: it.key, status: 'ok', file: it.out, chat: await page.url(), host: new URL(src, 'https://x').host, seconds: (Date.now() - t0) / 1000});
      await page.waitForTimeout(5000);
    }
  }
} catch (e) {
  results.push({status: 'error', error: String(e && e.message || e).slice(0, 300)});
}
__END__if (!handedOff) await task.finish({keep: []});
__PRINT__(${JSON.stringify(MARK)} + JSON.stringify({space: task.spaceId, handedOff, results}));
`;

// the steps the plan panel shows in CONNECT AI Browser, the same names the script marks with step()
export const stepPlan = (params) => [params.site.label + ' 열기', ...params.items.map((it) => '그림: ' + it.key)];

export function script(params, {browser: which = browser()} = {}) {
  const cab = which === 'cab';
  const body = BODY.replace('${JSON.stringify(MARK)}', JSON.stringify(MARK))
    .replace('__SPACE__', cab ? 'newTaskSpace' : 'taskSpace')
    .replace('__PAGE__', cab ? "__fit(task.page('p1'))" : "task.page('p1')")
    .replace('__STEP__', cab ? 'async (s) => { try { await task.step(s); } catch {} }' : 'async () => {}')
    .replace('__PLAN__', cab ? `try { await task.plan(${JSON.stringify(stepPlan(params))}); } catch {}` : '')
    .replace('__END__', cab ? "if (P.__cab.shot) try { await page.screenshot({path: P.__cab.shot}); say('last screen', P.__cab.shot); } catch {}\nif (!handedOff) try { await task.done(); } catch {}\n" : '')
    .replace('__PRINT__', cab ? 'await __print' : 'console.log');
  if (!cab) return `const P = ${JSON.stringify(params)};\n` + body;
  return `${CAB_FIRST}\nconst P = ${JSON.stringify({...params, __cab: {...B.cabStatus(), shot: B.shotFile('image')}})};\n${B.CAB_SHIM}\n` + body;
}

// runs the script in the browser its first line names (script() writes it). command = {file, shell} replaces the program (tests).
export function run(code, {timeoutMs = 20 * 60e3, log = () => {}, command = null} = {}) {
  const which = code.startsWith(CAB_FIRST) ? 'cab' : 'ego';
  const egoCmd = {file: process.platform === 'win32' ? 'ego-browser.cmd' : 'ego-browser', shell: process.platform === 'win32'};
  const c = command ? {...command, args: ['nodejs']} : B.command(which, {agent: AGENT, cabPath: CFG.cabPath, ego: egoCmd});
  const name = which === 'cab' ? 'cab' : 'ego-browser';
  return new Promise((resolve, reject) => {
    if (!c.file) return reject(new Error(c.missing));
    let p;
    try { p = spawn(c.file, c.args, {stdio: ['pipe', 'pipe', 'pipe'], shell: c.shell, windowsHide: true, env: c.env || process.env}); } catch (e) { return reject(new Error(name + ' could not start: ' + e.message)); }
    let out = '', err = '';
    const t = setTimeout(() => { try { p.kill(); } catch {} reject(new Error(name + ' timed out')); }, timeoutMs);
    p.stdout.on('data', (d) => { out += d; for (const l of String(d).split('\n')) if (l.startsWith('[image]')) log('        ' + l.slice(8)); });
    p.stderr.on('data', (d) => (err += d));
    p.stdin.on('error', () => {});
    p.on('error', () => { clearTimeout(t); reject(new Error(which === 'cab' ? `CONNECT AI Browser could not start (${c.file}). Install it once: ${B.INSTALL_CAB}` : 'Ego Lite (ego-browser) is not installed: https://lite.ego.app')); });
    p.on('close', (code) => {
      clearTimeout(t);
      const line = (out + '\n' + err).split('\n').map((l) => l.slice(Math.max(0, l.indexOf(MARK)))).reverse().find((l) => l.startsWith(MARK));
      const plain = which === 'cab' && B.cabError(err);
      if (!line) return reject(new Error(plain ? 'CONNECT AI Browser: ' + plain : `${name} exited ${code} without a result: ${(err || out).split('\n').slice(-4).join(' ')}`));
      try { resolve(JSON.parse(line.slice(MARK.length))); } catch { reject(new Error(name + ' result was not readable')); }
    });
    p.stdin.end(code);
  });
}

// draw every item on one site in one task space. items: [{key, prompt, shape}] -> files in outDir/_ego/
export async function batch({site = 'gemini', items, outDir, log = console.log}) {
  const S = SITES[site];
  if (!S) throw new Error(`--site ${site}: use ${Object.keys(SITES).join(', ')}`);
  if (items.length > S.max) throw new Error(`${items.length} pictures in one run is more than ${S.max} for ${S.label}. This engine is for a few pictures in your own account, not bulk runs: split the job, or use comfy (0 won, no limit).`);
  const dir = path.join(outDir, '_ego');
  fs.mkdirSync(dir, {recursive: true});
  const its = items.map((it) => ({...it, out: path.join(dir, `${it.file || it.key}.png`), ask: S.ask.replace('{shape}', it.shape).replace('{prompt}', it.prompt.replace(NO_TEXT, '').trim())}));
  const which = browser();
  log(`  ego   ${S.label} in ${B.LABEL[which]}, ${its.length} picture(s), one new task space`);
  const space = which === 'cab' ? `그림 직원 ${S.label} ${its.length}장 ${new Date().toTimeString().slice(0, 5)}` : `connect-ai-image ${path.basename(outDir)} ${Date.now()}`;
  const r = await run(script({site: S, items: its, space, timeoutMs: 180000}, {browser: which}), {log});
  for (const x of r.results || []) if (x.file) x.file = path.relative(outDir, x.file);
  fs.writeFileSync(path.join(dir, `log_${Date.now()}.json`), JSON.stringify({site, ...r}, null, 2) + '\n');
  return {...r, site, label: S.label, browser: B.LABEL[which]};
}
