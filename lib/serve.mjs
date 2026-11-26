// Service mode: a small image service on your own computer. One page and one endpoint:
//   POST /api/draw {prompt, style, size, image?}  ->  pictures at that size, checked, with what made them.
// The same engines and the same guard as the command line. One job at a time. Only on 127.0.0.1 unless you say --host.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import {loadPlatforms, pick} from './platforms.mjs';
import {listStyles, loadStyle} from './prompts.mjs';
import {draw, restyle} from './jobs.mjs';
import {guardPrompt} from './guard.mjs';
import {VERSION} from './name.mjs';

const MAX_BODY = 15 * 1024 * 1024;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

export function page({platforms, styles}) {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AI Image Studio</title>
<style>:root{--bg:#0B0A09;--ink:#EBE2D2;--dim:#8C8379;--gold:#D6892A;--line:#D6892A55}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 'Helvetica Neue',Inter,'Apple SD Gothic Neo',sans-serif}
main{max-width:1100px;margin:auto;padding:28px 16px 60px}.k{color:var(--gold);letter-spacing:.3em;font-size:12px}h1{font:400 42px/1.1 'Bodoni 72',Didot,Georgia,serif;margin:8px 0 18px}
form{display:grid;gap:12px;grid-template-columns:1fr 1fr}textarea{grid-column:1/-1;min-height:96px}textarea,select,input,button{font:inherit;color:var(--ink);background:#141210;border:1px solid var(--line);border-radius:8px;padding:10px 12px}
button{grid-column:1/-1;background:var(--gold);color:#0B0A09;font-weight:600;cursor:pointer;border:0}button:disabled{opacity:.5}label{font-size:13px;color:var(--dim);display:grid;gap:4px}.full{grid-column:1/-1}
#out{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;margin-top:24px}figure{margin:0}img{width:100%;display:block;border:1px solid var(--line)}figcaption{font-size:12px;color:var(--dim);margin-top:4px}.err{color:#E0605A}
@media(max-width:640px){form{grid-template-columns:1fr}}</style></head><body><main>
<div class="k">CONNECT AI LAB · AI IMAGE EMPLOYEE</div><h1>AI Image Studio</h1>
<form id="f"><textarea name="prompt" placeholder="무엇을 그릴까요? 예: 나무 테이블 위 핸드드립 커피, 아침 햇살"></textarea>
<label>스타일 / style<select name="style"><option value="">none</option>${styles.map((s) => `<option>${esc(s)}</option>`).join('')}</select></label>
<label>크기 / size<select name="size" multiple size="4">${Object.values(platforms).map((p, i) => `<option value="${esc(p.key)}"${i < 1 ? ' selected' : ''}>${esc(p.label)} ${p.w}x${p.h}</option>`).join('')}</select></label>
<label class="full">내 사진으로 스타일만 바꾸기 (선택) / restyle my picture<input type="file" name="image" accept="image/*"></label>
<button id="go">그리기 / Draw</button></form><p id="msg"></p><div id="out"></div>
<p style="color:var(--dim);font-size:12px;margin-top:40px">Every picture is AI-made. Real people, fake screenshots and numbers are never drawn. connect-ai-image ${VERSION}</p></main>
<script>
const f=document.getElementById('f'),msg=document.getElementById('msg'),out=document.getElementById('out'),go=document.getElementById('go');
const read=(file)=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file);});
f.onsubmit=async(e)=>{e.preventDefault();go.disabled=true;msg.className='';msg.textContent='그리는 중...';
 const body={prompt:f.prompt.value,style:f.style.value,size:[...f.size.selectedOptions].map(o=>o.value).join(',')};
 if(f.image.files[0])body.image=await read(f.image.files[0]);
 try{const r=await fetch('api/draw',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();
  if(!r.ok)throw new Error(j.error||r.status);msg.textContent=j.images.length+'장 · '+j.engine;
  for(const im of j.images){const fig=document.createElement('figure');const img=document.createElement('img');img.src=im.url;const c=document.createElement('figcaption');c.textContent=im.label+' '+im.w+'x'+im.h+' · '+im.engine+(im.seconds!=null?' · '+Math.round(im.seconds)+' s':'')+(im.status!=='ok'?' · '+im.status:'');fig.append(img,c);out.prepend(fig);}
 }catch(err){msg.className='err';msg.textContent=String(err.message||err);}finally{go.disabled=false;}};
</script></body></html>`;
}

export function serve({port = 8787, host = '127.0.0.1', outRoot = path.resolve('out', 'service'), log = console.log, ...engineOpts} = {}) {
  const platforms = loadPlatforms();
  const styles = listStyles();
  fs.mkdirSync(outRoot, {recursive: true});
  const realRoot = fs.realpathSync(outRoot);
  let queue = Promise.resolve();
  let waiting = 0;
  const MAX_WAITING = 3;
  const send = (res, code, body, type = 'application/json') => { res.writeHead(code, {'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}); res.end(type === 'application/json' ? JSON.stringify(body) : body); };
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://x');
      if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')) return send(res, 200, page({platforms, styles}), 'text/html; charset=utf-8');
      if (req.method === 'GET' && u.pathname === '/api/health') return send(res, 200, {ok: true, version: VERSION, engine: engineOpts.engine || 'comfy'});
      if (req.method === 'GET' && u.pathname.startsWith('/out/')) {
        let f = path.resolve(outRoot, decodeURIComponent(u.pathname.slice(5)));
        try { f = fs.realpathSync(f); } catch { return send(res, 404, {error: 'not found'}); }
        if (!f.startsWith(realRoot + path.sep) || !/\.(jpe?g|png|webp)$/i.test(f) || !fs.statSync(f).isFile()) return send(res, 404, {error: 'not found'});
        res.writeHead(200, {'Content-Type': /png$/i.test(f) ? 'image/png' : /webp$/i.test(f) ? 'image/webp' : 'image/jpeg', 'Cache-Control': 'no-store'});
        return fs.createReadStream(f).pipe(res);
      }
      if (req.method === 'POST' && u.pathname === '/api/draw') {
        if (waiting >= MAX_WAITING) return send(res, 503, {error: 'busy: a few pictures are already waiting. Try again in a minute.'});
        let size = 0; const chunks = [];
        for await (const c of req) { size += c.length; if (size > MAX_BODY) return send(res, 413, {error: 'too big (15 MB at most)'}); chunks.push(c); }
        const b = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        // over HTTP only the style sheets that come with the kit, never a file path
        if (b.style && !styles.includes(String(b.style))) return send(res, 400, {error: `unknown style. Use one of: ${styles.join(', ')}`});
        const style = b.style ? loadStyle(String(b.style)) : null;
        const want = pick(platforms, String(b.size || 'instagram_feed'));
        const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '_' + crypto.randomBytes(3).toString('hex');
        const outDir = path.join(outRoot, stamp);
        if (!b.image) {
          const g = guardPrompt(String(b.prompt || ''));
          if (!g.ok) return send(res, 400, {error: g.findings.filter((x) => x.level === 'block').map((x) => `${x.message} ${x.fix}`).join(' ')});
        }
        const job = async () => {
          if (b.image) {
            const m = String(b.image).match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/);
            if (!m) throw Object.assign(new Error('image must be a png, jpg or webp'), {code: 400});
            fs.mkdirSync(outDir, {recursive: true});
            const src = path.join(outDir, `upload.${m[1].replace('jpeg', 'jpg')}`);
            fs.writeFileSync(src, Buffer.from(m[2], 'base64'));
            if (!style) throw Object.assign(new Error('pick a style to restyle your picture'), {code: 400});
            return restyle({image: src, platforms: want, style, outDir, log: () => {}, ...engineOpts});
          }
          return draw({subject: String(b.prompt), platforms: want, style, outDir, log: () => {}, ...engineOpts});
        };
        waiting++;
        let gone = false;
        res.on('close', () => { if (!res.writableEnded) gone = true; });
        const run = () => (gone ? Promise.reject(Object.assign(new Error('the page was closed'), {code: 499})) : job());
        const p = queue.then(run, run);
        queue = p.catch(() => {});
        let r;
        try { r = await p; } finally { waiting--; }
        const images = Object.values(r.ledger.outputs).map((o) => { const d = r.ledger.drawings[o.drawing]; return {url: `out/${stamp}/${o.file}`, label: o.label, w: o.w, h: o.h, status: o.status, engine: d.engine, model: d.model, seconds: d.seconds}; });
        log(`  ${stamp}  ${images.length} picture(s)  ${String(b.prompt || 'restyle').slice(0, 60)}`);
        return send(res, 200, {ok: true, engine: engineOpts.engine || 'comfy', images, pending: r.pending.length, blocked: Object.keys(r.ledger.blocked)});
      }
      send(res, 404, {error: 'not found'});
    } catch (e) {
      try { if (!res.writableEnded && !res.destroyed) send(res, e.code === 400 ? 400 : 500, {error: String(e.message || e).slice(0, 400)}); } catch {}
    }
  });
  return new Promise((ok) => server.listen(port, host, () => { log(`  AI Image Studio: http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${port}/   (Ctrl+C to stop)`); ok(server); }));
}
