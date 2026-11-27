# NOTICE

connect-ai-image is source available by CONNECT AI LAB under MIT with the Commons Clause: free to use, change and share, not for resale (see LICENSE). No third-party code is copied into it. The parts below are installed, called over HTTP, downloaded by you, or used as a reference.

| Part | Source | Licence | How |
|---|---|---|---|
| `sharp` (and libvips) | lovell/sharp, npm | Apache-2.0 (libvips LGPL-3.0, prebuilt, dynamically linked) | Installed dependency: sizes, checks, EXIF note, contact sheet |
| ComfyUI | comfyanonymous/ComfyUI | GPL-3.0 | Not bundled. You install and run it; this kit talks to it over its local HTTP API (`/prompt`, `/object_info`, `/view`) with built-in nodes only |
| ComfyUI workflow shapes | ComfyUI built-in nodes and the model cards below | see each | Reference only: node names and the settings each model card recommends. The graphs are written in our own code, `lib/workflows.mjs` |
| FLUX.2 [klein] 4B | black-forest-labs/FLUX.2-klein-4B; files from Comfy-Org/Flux-2-Klein-4B | Apache-2.0 | Model you download yourself (only after you say yes). Default model of the comfy engine |
| Stable Diffusion XL base 1.0 | stabilityai/stable-diffusion-xl-base-1.0 | CreativeML Open RAIL++-M | Optional model. Commercial use allowed with the use restrictions in its licence |
| Z-Image Turbo | Tongyi-MAI/Z-Image-Turbo; files from Comfy-Org | Apache-2.0 | Optional model. Workflow builder supports it; not part of the measured showcase |
| Other models in `models.json` / `catalog.json` | each model card on Hugging Face | as listed there | Licence notes only, read from each card on 2026-11-27. Not legal advice: read the card of the file you install |
| Hugging Face Hub API | huggingface.co/api/models | Hugging Face terms | Read with no key by `models` (search, licence tags, file sizes) |
| CONNECT AI Browser (`cab`) | github.com/wonseokjung/connect-ai-browser | MIT | Optional, first choice for the browser engine. Called as a separate program (`cab nodejs`). Not bundled |
| Ego Lite (`ego-browser`) | lite.ego.app | its own terms | Optional. Called as a separate program for the browser engine when cab is not here. Not bundled |
| Gemini app, ChatGPT | gemini.google.com, chatgpt.com | each site's terms | Optional, through your own signed-in account in CONNECT AI Browser or Ego Lite. Pictures follow that site's terms; Gemini pictures carry Google's SynthID watermark |
| Skill installer, banner, browser bridge pattern, pixel crew format | connect-ai-writer, connect-ai-marketer, connect-ai-motion (CONNECT AI LAB) | MIT | Ours, reused |
| Other employees | connect-ai-writer, connect-ai-marketer (CONNECT AI LAB) | MIT | Optional. Read and written through files (`handoff/images.json`, the writer run folder), never bundled |
| Skill folder layout | anthropics/skills | Apache-2.0 | Reference for a router `skill/SKILL.md` with sub-skill files in `skill/skills/` |
| `styles/`, `examples/` | CONNECT AI LAB | ours (this licence) | Ours. Gold Hour Coffee and Seo-a are made up |
| `examples/gallery/` | drawn by this tool with FLUX.2 [klein] 4B (Apache-2.0) on CONNECT AI LAB's computer | ours (this licence) | Replayed by `demo`. `provenance.json` says the model, machine, seconds and seed of each |
| `skill/assets/painter/` | CONNECT AI LAB, drawn in code (`scripts/render-painter.mjs`) | ours (this licence) | Chat nameplates only |
| `docs/showcase/*` | made with this tool; one frame pair from a connect-ai-writer run of AI Mentor Jay's own lesson | All rights reserved | Showcase only; do not reuse |
| `docs/banner.jpg`, `docs/social-preview.jpg`, `docs/brand/jay.jpg` | AI Mentor Jay | All rights reserved | Brand images; do not reuse |

## Licence

MIT with the Commons Clause (see LICENSE). That makes it source available, not "open source" in the OSI sense: you may use, change and share it, and use it for your own business and channels. You may not Sell it, which the Commons Clause defines as giving others, for a fee, a product or service whose value comes entirely or substantially from this software (for example selling the tool, paid access to it, or a paid course or hosting built mainly on it). The pictures you make are yours, under the licence of the model or site that drew them.
