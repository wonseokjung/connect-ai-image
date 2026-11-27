// report.md (for you and your agent) and index.html (a gallery to look at). Both say what made every picture.
import fs from 'node:fs';
import path from 'node:path';
import {VERSION} from './name.mjs';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cell = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\n/g, ' ');

export function writeReport(outDir, L, {pending = [], sheet = null} = {}) {
  const outs = Object.values(L.outputs);
  const drawings = Object.entries(L.drawings);
  const fails = outs.filter((o) => o.status === 'fail').length, looks = outs.filter((o) => o.status === 'look').length;
  const engines = [...new Set(drawings.map(([, d]) => d.engine))];
  const timed = drawings.map(([, d]) => d).filter((d) => d.seconds != null && !String(d.engine).startsWith('replay'));
  const md = [`# ${L.title}`, '', `connect-ai-image ${VERSION} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · engine: ${engines.join(', ') || 'none yet'}`, ''];
  md.push(fails ? `**${fails} picture(s) failed a check. Do not use those.**` : outs.length ? `**Every picture passed the checks${looks ? `; ${looks} to look at once` : ''}.**` : '**No pictures yet.**', '');
  const egoLast = (L.ego || []).at(-1);
  if (pending.length && pending[0].waiting === 'ego') {
    md.push(egoLast?.handedOff ? `**Signed out of ${pending[0].site}.** ${egoLast.browser || 'The browser'} shows the sign-in page. Sign in there yourself (we never type a password), then run the same command again.` : `**${pending.length} picture(s) were not made on ${pending[0].site}.**`, '');
    for (const x of egoLast?.results || []) if (x.status !== 'ok') md.push(`- ${x.key || 'page'}: ${x.status}${x.said ? `, the site said: "${String(x.said).replace(/\s+/g, ' ').replace(/^Gemini said /, '')}"` : ''}${x.seconds ? ` (${Math.round(x.seconds)} s)` : ''}`);
    md.push('');
  } else if (pending.length) md.push(`**${pending.length} picture(s) wait for your agent.** Open \`_agent/jobs.json\`, draw each one, save it as \`save_as\`, then run the same command again.`, '');
  if (Object.keys(L.blocked).length) {
    md.push('## Stopped before drawing', '');
    for (const [id, b] of Object.entries(L.blocked)) md.push(`- **${id}**: ${b.findings.filter((f) => f.level === 'block').map((f) => `${f.message} ${f.fix}`).join(' ')}`);
    md.push('');
  }
  md.push('## Drawings', '', '| drawing | engine | model | licence | size | seed | steps | seconds | checks |', '|---|---|---|---|---|---|---|---|---|');
  for (const [k, d] of drawings) md.push(`| ${k} | ${cell(d.engine)} | ${cell(d.model || '-')} | ${cell(d.license)} | ${d.w}x${d.h} | ${d.seed ?? '-'} | ${d.steps ?? '-'} | ${d.seconds != null ? d.seconds.toFixed(1) : '-'} | ${cell((d.findings || []).map((f) => `${f.level}: ${f.message}`).join('; ') || 'ok')} |`);
  if (timed.length) md.push('', `Drawn here: ${timed.length}, ${(timed.reduce((a, d) => a + d.seconds, 0) / timed.length).toFixed(1)} s each on average.`);
  md.push('', '## Files', '', '| status | picture | size | official size | file | checks |', '|---|---|---|---|---|---|');
  for (const o of outs) md.push(`| ${o.status} | ${o.job} | ${o.w}x${o.h} | ${o.verified ? 'yes' : 'no, check the platform'} | ${o.file} | ${cell((o.findings || []).map((f) => f.message).join('; ') || 'ok')} |`);
  md.push('', '## Prompts', '');
  for (const [k, d] of drawings) md.push(`- **${k}**${d.refs?.length ? ` (reference: ${d.refs.join(', ')})` : ''}: ${d.prompt}`);
  md.push('', '## What the checks mean', '',
    '- size: the file is exactly the platform size. "official size: no" means the size is a common choice from guides; check the platform.',
    '- blank, black, white: an empty or failed drawing (one flat colour, or almost black or white). Never use it.',
    '- near-duplicate: two different drawings came out almost the same (64-bit picture hash, distance 6 or less).',
    '- style: the main colours are far from the style sheet\'s palette.',
    '- The guard reads the prompt before drawing (real people, fake proof, sexual or gory words, words in the picture that are not yours). It does not read the picture: look at every picture before you post.',
    '- Every file says inside it (EXIF) that it is AI-made and by which engine. Some platforms ask you to label AI pictures when you post.',
    '', 'Licence per model is a note from `models.json`, not legal advice. Read the model card.');
  fs.writeFileSync(path.join(outDir, 'report.md'), md.join('\n') + '\n');

  const cards = outs.map((o) => {
    const d = L.drawings[o.drawing] || {};
    return `<figure class="${o.status}"><a href="${esc(o.file)}"><img loading="lazy" src="${esc(o.file)}" alt="${esc(d.subject)}" style="aspect-ratio:${o.w}/${o.h}"></a><figcaption><b>${esc(o.label)}</b> <span>${o.w}x${o.h}</span><br><span>${esc(d.engine)}${d.model ? ' · ' + esc(d.model.replace(/\.safetensors$/, '')) : ''}${d.seconds != null ? ' · ' + Math.round(d.seconds) + ' s' : ''}</span>${(o.findings || []).length || (d.findings || []).length ? `<br><em>${esc([...(d.findings || []), ...(o.findings || [])].map((f) => f.message).join('; '))}</em>` : ''}</figcaption></figure>`;
  }).join('\n');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(L.title)}</title>
<style>:root{--bg:#0B0A09;--ink:#EBE2D2;--dim:#8C8379;--gold:#D6892A}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 'Helvetica Neue',Inter,'Apple SD Gothic Neo',sans-serif;padding:28px 16px 60px;max-width:1400px;margin:auto}
.k{color:var(--gold);letter-spacing:.3em;font-size:12px}h1{font:400 40px/1.1 'Bodoni 72',Didot,Georgia,serif;margin:8px 0 6px}p{color:var(--dim);margin:4px 0 18px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}figure{margin:0}img{width:100%;display:block;object-fit:cover;border:1px solid #D6892A40}
figcaption{font-size:13px;margin-top:6px}figcaption span{color:var(--dim)}em{color:#E0605A;font-style:normal}.ok b{color:#7FB069}.look b{color:var(--gold)}.fail b{color:#E0605A}a{color:var(--gold)}</style></head><body>
<div class="k">CONNECT AI LAB · AI IMAGE EMPLOYEE</div><h1>${esc(L.title)}</h1>
<p>${outs.length} files from ${drawings.length} drawings · engine ${esc(engines.join(', '))} · every picture is AI-made · <a href="report.md">report.md</a>${sheet ? ` · <a href="${esc(path.basename(sheet))}">contact sheet</a>` : ''} · nothing was posted</p>
<div class="g">${cards}</div></body></html>`;
  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  return path.join(outDir, 'report.md');
}
