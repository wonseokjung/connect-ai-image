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
  const styleInfo = styles.map((s) => { const st = loadStyle(s); return {key: s, about: st?.about || '', palette: st?.palette || []}; });
  const sizes = Object.values(platforms);
  const DEFAULT = ['naver_blog', 'threads', 'instagram_feed'];
  const sw = (pal) => pal.slice(0, 4).map((c) => `<i style="background:${esc(c)}"></i>`).join('');
  const ratio = (p) => { const r = p.w / p.h; return r >= 1 ? `width:22px;height:${Math.round(22 / r)}px` : `height:22px;width:${Math.round(22 * r)}px`; };
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AI Image Studio</title>
<style>:root{--bg:#0B0A09;--panel:#12100E;--ink:#EBE2D2;--dim:#8C8379;--gold:#D6892A;--line:#D6892A40;--soft:#ffffff12}*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 'Helvetica Neue',Inter,'Apple SD Gothic Neo',sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:1180px;margin:auto;padding:36px 16px 64px}.k{color:var(--gold);letter-spacing:.32em;font-size:11px;text-transform:uppercase}
h1{font:400 clamp(34px,5vw,52px)/1.05 'Bodoni 72',Didot,Georgia,serif;margin:10px 0 6px;letter-spacing:-.01em}.sub{color:var(--dim);margin:0 0 26px}
.box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px}textarea{width:100%;min-height:92px;resize:vertical;border:0;background:transparent;color:var(--ink);font-weight:300;font-size:20px;line-height:1.45;outline:0;font-family:inherit}
textarea::placeholder{color:#5d564e}.h{font-size:11px;letter-spacing:.22em;color:var(--dim);text-transform:uppercase;margin:22px 0 10px}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chip{position:relative}.chip input{position:absolute;opacity:0;inset:0;cursor:pointer}
.chip>span{display:flex;align-items:center;gap:9px;padding:9px 13px;border:1px solid var(--soft);border-radius:999px;color:var(--dim);font-size:13px;transition:.15s;white-space:nowrap}
.chip input:checked+span:before{content:'✓';color:var(--gold);font-size:12px}.chip input[type=radio]:checked+span:before{content:none}.chip input:checked+span{border-color:var(--gold);color:var(--ink);background:#D6892A14}.chip input:focus-visible+span{outline:2px solid var(--gold)}
.shape{display:inline-block;border:1.5px solid currentColor;border-radius:2px;opacity:.8}.chip small{color:#6f675e}
.sw{display:inline-flex}.sw i{width:10px;height:10px;border-radius:50%;margin-left:-3px;border:1px solid #0B0A09}
.drop{display:flex;align-items:center;gap:14px;border:1px dashed var(--line);border-radius:12px;padding:14px 16px;color:var(--dim);cursor:pointer;position:relative}
.drop input{position:absolute;inset:0;opacity:0;cursor:pointer}.drop img{height:48px;border-radius:6px;display:none}.drop b{color:var(--ink);font-weight:500}
.row{display:flex;gap:12px;align-items:center;margin-top:24px}button{flex:1;font-family:inherit;font-weight:600;font-size:16px;background:var(--gold);color:#0B0A09;border:0;border-radius:12px;padding:15px;cursor:pointer;letter-spacing:.02em}
button:disabled{opacity:.55;cursor:wait}#msg{color:var(--dim);font-size:13px;min-height:20px;margin:14px 2px 0}.err{color:#E0605A!important}
#out{display:grid;align-items:start;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:22px;margin-top:30px}figure{margin:0;background:var(--panel);border:1px solid var(--soft);border-radius:12px;overflow:hidden}
figure a{display:block;background:#000}figure img{width:100%;display:block}figcaption{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--dim);padding:10px 12px}
figcaption b{color:var(--ink);font-weight:500}.dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#6FAF73;margin-right:6px}.dot.look{background:var(--gold)}.dot.fail{background:#E0605A}
.ft{color:#5d564e;font-size:12px;margin-top:48px}.st{font-size:11px;letter-spacing:.06em}.st.ok{color:#6FAF73}.st.look{color:var(--gold)}.st.fail{color:#E0605A}#clr{display:none;background:none;border:1px solid var(--soft);color:var(--dim);flex:0 0 auto;padding:8px 12px;font-size:12px;border-radius:8px;position:relative;z-index:2}textarea:disabled{opacity:.35}@media(max-width:640px){figure img{max-height:320px;object-fit:contain}.chip>span{padding:7px 10px;font-size:12px}.chip small{display:none}}</style></head><body><main>
<div class="k">CONNECT AI LAB · AI Image Employee</div><h1>AI Image Studio</h1><p class="sub">한 문장이면 플랫폼마다 크기를 맞춰서 그려요. 내 컴퓨터에서.</p>
<form id="f"><div class="box"><textarea name="prompt" placeholder="무엇을 그릴까요? 예: 나무 테이블 위 핸드드립 커피, 아침 햇살"></textarea></div>
<div class="h">크기 · Sizes</div><div class="chips">${sizes.map((p) => `<label class="chip"><input type="checkbox" name="size" value="${esc(p.key)}"${DEFAULT.includes(p.key) ? ' checked' : ''}><span><i class="shape" style="${ratio(p)}"></i>${esc(p.label)} <small>${p.w}x${p.h}</small></span></label>`).join('')}</div>
<div class="h">스타일 · Style</div><div class="chips"><label class="chip"><input type="radio" name="style" value=""><span>없음 · none</span></label>${styleInfo.map((s, i) => `<label class="chip" title="${esc(s.about)}"><input type="radio" name="style" value="${esc(s.key)}"${i === 0 ? ' checked' : ''}><span><span class="sw">${sw(s.palette)}</span>${esc(s.key)}</span></label>`).join('')}</div>
<div class="h">내 사진 스타일만 바꾸기 (선택) · Restyle my picture</div><label class="drop"><input type="file" name="image" accept="image/png,image/jpeg,image/webp"><img id="pv" alt=""><span id="dl" style="flex:1"><b>사진 고르기</b> · JPG, PNG, WebP · 10 MB까지. 고르면 글 대신 이 사진을 참고해서 다시 그려요(FLUX.2 [klein])</span><button type="button" id="clr">사진 지우기</button></label>
<div class="row"><button id="go">그리기 · Draw</button></div></form><p id="msg"></p><div id="out"></div>
<p class="ft">Every picture here is AI-made. Prompts that name real people or ask for fake screenshots, reviews or numbers are stopped before drawing. Look at faces, words and numbers yourself before you post. Nothing is posted from here. connect-ai-image ${VERSION}</p></main>
<script>
const f=document.getElementById('f'),msg=document.getElementById('msg'),out=document.getElementById('out'),go=document.getElementById('go'),pv=document.getElementById('pv'),dl=document.getElementById('dl');
const read=(file)=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file);});
const clr=document.getElementById('clr');const reset=()=>{f.image.value='';pv.style.display='none';clr.style.display='none';f.prompt.disabled=false;go.textContent='그리기 · Draw';dl.innerHTML='<b>사진 고르기</b> · JPG, PNG, WebP · 10 MB까지';};
clr.onclick=(e)=>{e.preventDefault();e.stopPropagation();reset();};
f.image.onchange=async()=>{const x=f.image.files[0];if(!x)return reset();if(x.size>10*1024*1024){reset();msg.className='err';msg.textContent='사진이 10 MB보다 커요. 조금 줄여서 올려 주세요.';return;}pv.src=await read(x);pv.style.display='block';clr.style.display='block';f.prompt.disabled=true;go.textContent='이 사진 다시 그리기 · Restyle';const st=f.querySelector('input[name=style]:checked');if(!st||!st.value)f.querySelector('input[name=style][value="'+${JSON.stringify(styles[0] || '')}+'"]').checked=true;dl.textContent=x.name+' · 고른 스타일로 다시 그려요';};
f.onsubmit=async(e)=>{e.preventDefault();const size=[...f.querySelectorAll('input[name=size]:checked')].map(o=>o.value).join(',');
 if(!size){msg.className='err';msg.textContent='크기를 하나 이상 골라 주세요.';return;}
 go.disabled=true;msg.className='';const t0=Date.now();const tick=setInterval(()=>{msg.textContent='그리는 중 · '+((Date.now()-t0)/1000).toFixed(0)+' s';},250);
 const body={prompt:f.prompt.value,style:(f.querySelector('input[name=style]:checked')||{}).value||'',size};
 if(f.image.files[0])body.image=await read(f.image.files[0]);
 try{const r=await fetch('api/draw',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();
  if(!r.ok)throw new Error(j.error||r.status);msg.textContent=j.images.length+'장 · '+j.engine+' · '+((Date.now()-t0)/1000).toFixed(1)+' s'+(j.pending?' · 대기 '+j.pending+'건':'')+(j.blocked&&j.blocked.length?' · 막힘 '+j.blocked.length+'건':'');
  for(const im of j.images.slice().reverse()){const fig=document.createElement('figure');const a=document.createElement('a');a.href=im.url;a.target='_blank';const img=document.createElement('img');img.src=im.url;img.alt=im.label;a.append(img);
   const c=document.createElement('figcaption');const L=document.createElement('span');const d=document.createElement('i');d.className='dot'+(im.status==='ok'?'':im.status==='fail'?' fail':' look');const b=document.createElement('b');b.textContent=im.label;L.append(d,b);
   const R=document.createElement('span');const T=document.createElement('span');T.className='st '+(im.status==='ok'?'ok':im.status==='fail'?'fail':'look');T.textContent=im.status==='ok'?' 확인 완료':im.status==='fail'?' 쓰지 마세요':' 한 번 보세요';L.append(T);R.textContent=im.w+'x'+im.h+' · '+im.engine+(im.seconds!=null?' · '+im.seconds.toFixed(1)+' s':'');c.append(L,R);fig.append(a,c);out.prepend(fig);}
 }catch(err){msg.className='err';msg.textContent=String(err.message||err);}finally{clearInterval(tick);go.disabled=false;}};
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
