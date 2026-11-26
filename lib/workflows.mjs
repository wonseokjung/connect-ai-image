// Workflow builder: the ComfyUI API graph for each model family, with the settings from the model's own card
// and ComfyUI's official templates. Built-in nodes only. validate() checks the graph against the running
// ComfyUI (/object_info): every node type exists and every model file is one ComfyUI can see.
import fs from 'node:fs';
import path from 'node:path';

export const FAMILIES = {
  flux2: {
    label: 'FLUX.2 [klein]',
    find: {unet: [/klein-4b(?!.*base)/i, /klein[-_]?4b/i, /klein/i], clip: [/qwen_?3_?4b(?!.*fp4)/i, /qwen.*3.*4b/i], vae: [/flux2.*vae|flux-2.*vae/i]},
    clipType: 'flux2', refs: true,
    settings: (files) => (/base/i.test(files.unet || '') ? {steps: 20, cfg: 5} : {steps: 4, cfg: 1}),
  },
  zimage: {
    label: 'Z-Image',
    find: {unet: [/z[-_]?image/i], clip: [/qwen_?3_?4b(?!.*fp4)/i, /qwen.*3.*4b/i], vae: [/^ae\.safetensors$/i, /\bae\b/i]},
    clipType: 'lumina2', refs: false,
    settings: () => ({steps: 8, cfg: 1, sampler: 'res_multistep', scheduler: 'simple', shift: 3}),
  },
  sdxl: {
    label: 'Stable Diffusion XL',
    find: {ckpt: [/sd_xl_base/i, /sdxl/i, /xl/i]},
    refs: false,
    settings: () => ({steps: 25, cfg: 6.5, sampler: 'dpmpp_2m', scheduler: 'karras'}),
    negative: 'text, letters, watermark, logo, signature, lowres, blurry, deformed, extra fingers',
  },
};

const pickBy = (list, res) => { for (const re of res) { const hit = (list || []).find((n) => re.test(n)); if (hit) return hit; } return null; };

// what ComfyUI can load: lists from /object_info
export function available(info) {
  const opts = (node, k) => { const v = info[node]?.input?.required?.[k]; return Array.isArray(v?.[0]) ? v[0] : v?.[1]?.options || []; };
  return {unet: opts('UNETLoader', 'unet_name'), clip: opts('CLIPLoader', 'clip_name'), clipTypes: opts('CLIPLoader', 'type'), vae: opts('VAELoader', 'vae_name'), ckpt: opts('CheckpointLoaderSimple', 'ckpt_name'), nodes: Object.keys(info)};
}

// which families can run on this ComfyUI, with their files
export function families(av, env = process.env) {
  const out = [];
  for (const [id, f] of Object.entries(FAMILIES)) {
    const files = {};
    for (const [k, res] of Object.entries(f.find)) files[k] = pickBy(av[k], res);
    if (id === 'flux2' && env.COMFY_UNET) Object.assign(files, {unet: env.COMFY_UNET, clip: env.COMFY_CLIP || files.clip, vae: env.COMFY_VAE || files.vae});
    // z-image and flux2 share the text encoder name: tell them apart by the model file
    if (id === 'zimage' && files.unet && /klein|flux/i.test(files.unet)) files.unet = null;
    const ready = Object.values(files).every(Boolean);
    out.push({id, label: f.label, files, ready, refs: f.refs, settings: f.settings(files)});
  }
  return out;
}

export function build(fam, {prompt, w, h, seed, steps, cfg, refs = [], tag = 'img', paint = null}) {
  const F = FAMILIES[fam.id];
  const s = {...fam.settings, ...(steps ? {steps} : {}), ...(cfg != null ? {cfg} : {})};
  const save = (from) => ({class_type: 'SaveImage', inputs: {images: from, filename_prefix: `connect-ai-image/${tag}`}, _meta: {title: 'out'}});
  if (fam.id === 'sdxl') {
    return titled({
      ckpt: {class_type: 'CheckpointLoaderSimple', inputs: {ckpt_name: fam.files.ckpt}},
      pos: {class_type: 'CLIPTextEncode', inputs: {clip: ['ckpt', 1], text: prompt}},
      neg: {class_type: 'CLIPTextEncode', inputs: {clip: ['ckpt', 1], text: F.negative}},
      lat: {class_type: 'EmptyLatentImage', inputs: {width: w, height: h, batch_size: 1}},
      ks: {class_type: 'KSampler', inputs: {model: ['ckpt', 0], positive: ['pos', 0], negative: ['neg', 0], latent_image: ['lat', 0], seed, steps: s.steps, cfg: s.cfg, sampler_name: s.sampler, scheduler: s.scheduler, denoise: 1}},
      dec: {class_type: 'VAEDecode', inputs: {samples: ['ks', 0], vae: ['ckpt', 2]}},
      save: save(['dec', 0]),
    }, fam);
  }
  if (fam.id === 'zimage') {
    return titled({
      unet: {class_type: 'UNETLoader', inputs: {unet_name: fam.files.unet, weight_dtype: 'default'}},
      clip: {class_type: 'CLIPLoader', inputs: {clip_name: fam.files.clip, type: F.clipType, device: 'default'}},
      vae: {class_type: 'VAELoader', inputs: {vae_name: fam.files.vae}},
      ms: {class_type: 'ModelSamplingAuraFlow', inputs: {model: ['unet', 0], shift: s.shift}},
      pos: {class_type: 'CLIPTextEncode', inputs: {clip: ['clip', 0], text: prompt}},
      neg: {class_type: 'ConditioningZeroOut', inputs: {conditioning: ['pos', 0]}},
      lat: {class_type: 'EmptySD3LatentImage', inputs: {width: w, height: h, batch_size: 1}},
      ks: {class_type: 'KSampler', inputs: {model: ['ms', 0], positive: ['pos', 0], negative: ['neg', 0], latent_image: ['lat', 0], seed, steps: s.steps, cfg: s.cfg, sampler_name: s.sampler, scheduler: s.scheduler, denoise: 1}},
      dec: {class_type: 'VAEDecode', inputs: {samples: ['ks', 0], vae: ['vae', 0]}},
      save: save(['dec', 0]),
    }, fam);
  }
  // flux2: laid out like ComfyUI's own "Image Edit (Flux.2 Klein 4B)" blueprint, up to 4 reference pictures
  const g = {
    unet: {class_type: 'UNETLoader', inputs: {unet_name: fam.files.unet, weight_dtype: 'default'}},
    clip: {class_type: 'CLIPLoader', inputs: {clip_name: fam.files.clip, type: F.clipType, device: 'default'}},
    vae: {class_type: 'VAELoader', inputs: {vae_name: fam.files.vae}},
    pos: {class_type: 'CLIPTextEncode', inputs: {clip: ['clip', 0], text: prompt}},
    neg: {class_type: 'CLIPTextEncode', inputs: {clip: ['clip', 0], text: ''}},
    lat: {class_type: 'EmptyFlux2LatentImage', inputs: {width: w, height: h, batch_size: 1}},
    sch: {class_type: 'Flux2Scheduler', inputs: {steps: s.steps, width: w, height: h}},
    smp: {class_type: 'KSamplerSelect', inputs: {sampler_name: 'euler'}},
    noise: {class_type: 'RandomNoise', inputs: {noise_seed: seed}},
  };
  let pos = ['pos', 0], neg = ['neg', 0];
  refs.forEach((name, i) => {
    g[`r${i}`] = {class_type: 'LoadImage', inputs: {image: name}};
    g[`rs${i}`] = {class_type: 'ImageScaleToTotalPixels', inputs: {image: [`r${i}`, 0], upscale_method: 'lanczos', megapixels: 1, resolution_steps: 1}};
    g[`re${i}`] = {class_type: 'VAEEncode', inputs: {pixels: [`rs${i}`, 0], vae: ['vae', 0]}};
    g[`rp${i}`] = {class_type: 'ReferenceLatent', inputs: {conditioning: pos, latent: [`re${i}`, 0]}};
    g[`rn${i}`] = {class_type: 'ReferenceLatent', inputs: {conditioning: neg, latent: [`re${i}`, 0]}};
    pos = [`rp${i}`, 0]; neg = [`rn${i}`, 0];
  });
  let latent = ['lat', 0];
  if (paint) {
    g.pc = {class_type: 'LoadImage', inputs: {image: paint.canvas}};
    g.pce = {class_type: 'VAEEncode', inputs: {pixels: ['pc', 0], vae: ['vae', 0]}};
    g.pm = {class_type: 'LoadImageMask', inputs: {image: paint.mask, channel: 'red'}};
    g.pl = {class_type: 'SetLatentNoiseMask', inputs: {samples: ['pce', 0], mask: ['pm', 0]}};
    latent = ['pl', 0];
  }
  g.guide = {class_type: 'CFGGuider', inputs: {model: ['unet', 0], positive: pos, negative: neg, cfg: s.cfg}};
  g.run = {class_type: 'SamplerCustomAdvanced', inputs: {noise: ['noise', 0], guider: ['guide', 0], sampler: ['smp', 0], sigmas: ['sch', 0], latent_image: latent}};
  g.dec = {class_type: 'VAEDecode', inputs: {samples: ['run', 0], vae: ['vae', 0]}};
  g.save = save(['dec', 0]);
  return titled(g, fam);
}

// readable node titles, so the JSON opened in ComfyUI reads like the steps it does
const TITLES = {unet: 'Model', ckpt: 'Model (one file)', clip: 'Text encoder', vae: 'VAE (pixels <-> latent)', ms: 'Model sampling', pos: 'Your sentence', neg: 'Negative (empty)', lat: 'Canvas size', sch: 'Steps', smp: 'Sampler', noise: 'Seed', guide: 'Guider', run: 'Draw', ks: 'Draw', dec: 'Decode to pixels', save: 'Save picture', pc: 'Canvas picture', pce: 'Canvas to latent', pm: 'Mask', pl: 'Masked latent'};
export function titled(g, fam) {
  for (const [id, n] of Object.entries(g)) {
    if (n._meta?.title && id !== 'save') continue;
    let t = TITLES[id] || (/^r\d/.test(id) ? `Reference ${Number(id.slice(1)) + 1}` : /^rs\d/.test(id) ? `Reference ${Number(id.slice(2)) + 1}: 1 MP` : /^re\d/.test(id) ? `Reference ${Number(id.slice(2)) + 1}: to latent` : /^r[pn]\d/.test(id) ? `Reference ${Number(id.slice(2)) + 1}: ${id[1] === 'p' ? 'positive' : 'negative'}` : null);
    if (!t) continue;
    if (id === 'unet' || id === 'ckpt') t += ` · ${fam.label}`;
    if (id === 'neg' && fam.id === 'sdxl') t = 'Negative words';
    n._meta = {title: `connect-ai-image · ${t}`};
  }
  return g;
}

// every node exists on this ComfyUI, every model file is one it can load, every link points to a node in the graph
export function validate(g, info) {
  const errors = [];
  const av = available(info);
  for (const [id, n] of Object.entries(g)) {
    if (!info[n.class_type]) { errors.push(`node ${id}: ComfyUI has no "${n.class_type}" (update ComfyUI)`); continue; }
    for (const [k, v] of Object.entries(n.inputs)) {
      if (Array.isArray(v) && typeof v[0] === 'string' && typeof v[1] === 'number' && !g[v[0]]) errors.push(`node ${id}.${k}: links to missing node ${v[0]}`);
    }
    const file = {UNETLoader: ['unet_name', av.unet], CLIPLoader: ['clip_name', av.clip], VAELoader: ['vae_name', av.vae], CheckpointLoaderSimple: ['ckpt_name', av.ckpt]}[n.class_type];
    if (file && !file[1].includes(n.inputs[file[0]])) errors.push(`node ${id}: ComfyUI cannot see the file ${n.inputs[file[0]]}`);
    if (n.class_type === 'CLIPLoader' && av.clipTypes.length && !av.clipTypes.includes(n.inputs.type)) errors.push(`node ${id}: text encoder type "${n.inputs.type}" not in this ComfyUI`);
  }
  return {ok: !errors.length, errors};
}

export function save(g, file) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const clean = JSON.parse(JSON.stringify(g));
  fs.writeFileSync(file, JSON.stringify(clean, null, 2) + '\n');
  return file;
}
