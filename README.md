<p align="center"><img src="docs/banner.jpg" width="100%" alt="AI Mentor Jay, the AI Image Agent by CONNECT AI LAB"></p>

<p align="center">
  <b>CONNECT AI LAB</b> · AI education for everyone · 모두를 위한 AI 교육<br>
  <a href="https://wonseokjung.github.io/connect-ai-image/"><b>Follow along with the textbook</b></a> · <a href="https://www.youtube.com/@CONNECT-AI-LAB">YouTube: CONNECT AI LAB</a> · <a href="https://www.aicitybuilders.com/vibecoding">Course: Visual Vibe Coding</a> · <a href="README.ko.md">한국어</a>
</p>

# connect-ai-image: the AI Image Agent

**Give it one sentence, and it draws a picture sized for every platform: Naver blog, Threads, X, LinkedIn, Instagram, a YouTube thumbnail base and a Shorts cover. On your own computer, for free.**

```bash
npx github:wonseokjung/connect-ai-image install-skill
```

Paste that line into your agent's chat (Claude Code, Codex, Antigravity, Cursor) and ask it to install. Then open a new chat and say: "Draw an Instagram feed picture for my cafe."

You need [Node.js](https://nodejs.org) 20.9 or newer and a coding agent. To draw for free on your own computer you also need [ComfyUI](https://github.com/comfyanonymous/ComfyUI) and one model, and this agent looks at your computer and tells you which one. No paid API key.

<p align="center">
  <img src="skill/assets/painter/greet.gif" width="68" alt="Court painter, greeting">&nbsp;
  <img src="skill/assets/painter/draw.gif" width="68" alt="Court painter, drawing">&nbsp;
  <img src="skill/assets/painter/check.gif" width="68" alt="Court painter, checking">&nbsp;
  <img src="skill/assets/painter/done.gif" width="68" alt="Court painter, done"><br>
  <sub><b>도화서 화원</b>, the Joseon court painter (CONNECT AI HQ pixel crew): shows up in chat for greet, draw, check and done. Never inside your pictures.</sub>
</p>

## Skills

Everything below ran for real on my two Macs (Apple M5 Max, 64 GB). Under each picture: its size, which engine made it, and how many seconds it took.

<table>
<tr>
<td colspan="2" valign="top"><img src="docs/showcase/all-sizes.jpg" width="100%" alt="One sentence, every size"><br><b>One sentence, every size</b><br><sub>"A desk lamp lighting a notebook and a laptop." Nine sizes from that one sentence. One new drawing per shape, shared by the sizes with the same shape; fitting each exact size only trims the edges.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/showcase/series.jpg" width="100%" alt="Brand series"><br><b>Brand series</b><br><sub>Five pictures, Monday to Friday, from one style sheet. Light and colours hold together as one set. The cafe is made up (Gold Hour Coffee).</sub></td>
<td width="50%" valign="top"><img src="docs/showcase/character.jpg" width="100%" alt="Character sheet"><br><b>Character sheet</b><br><sub>A made-up person: the sheet first, then every scene drawn from that sheet. Face, hair and apron stay close from scene to scene (each scene is redrawn, so small details shift). Never a real person.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/showcase/restyle.jpg" width="100%" alt="Restyle"><br><b>Restyle</b><br><sub>Redrawn from your picture in another look; the layout stays close. This one is paper-cut.</sub></td>
<td width="50%" valign="top"><img src="docs/showcase/extend.jpg" width="100%" alt="Other sizes"><br><b>Other sizes</b><br><sub>A plain resize is a crop done by code (no AI). When the sides need more picture, the AI draws the same scene again in the new shape. Close, not pixel-exact.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/showcase/ego-gemini.jpg" width="100%" alt="Gemini in Ego Lite"><br><b>Sites you are signed in to</b><br><sub>Drawn in the Gemini app I am signed in to in Ego Lite, downloaded into the run folder. 31 to 34 seconds for one (measured twice). Signed out: it stops and hands you the sign-in page. It never types a password.</sub></td>
<td width="50%" valign="top"><img src="docs/showcase/writer.jpg" width="100%" alt="With the AI Writing Agent"><br><b>With the AI Writing Agent</b> · <a href="https://github.com/wonseokjung/connect-ai-writer"><code>connect-ai-writer</code></a><br><sub>It reads a writer post, finds the parts with no picture and the <code>[image: gen ...]</code> lines, draws them and writes them back. My video frames stay. Run the writer's build and they are in the preview.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/showcase/studio.jpg" width="100%" alt="AI Image Studio"><br><b>An image service on your computer</b><br><sub>Run <code>serve</code> and open <code>http://127.0.0.1:8787</code> in your browser. Type a prompt (Korean works too) or upload a picture, get it back in your style. Only on your computer unless you say otherwise.</sub></td>
<td width="50%" valign="top"><img src="docs/showcase/sdxl-test.jpg" width="100%" alt="SDXL workflow test"><br><b>"What is my computer?"</b><br><sub><code>doctor</code> reads your chip, memory and disk and picks three models that fit, plus a live Hugging Face list with licences. It builds the ComfyUI workflow for each model, checks it, and draws one test. This one is SDXL.</sub></td>
</tr>
</table>

## Measured times

On my Macs (Apple M5 Max, 64 GB memory, ComfyUI 0.46), two machines with the same chip.

| What | Model | Time |
|---|---|---|
| one 1024x1024 picture | FLUX.2 [klein] 4B, 4 steps | 4.0 s (19.8 s the first time, while the model loads) |
| one platform-size picture (about 1 MP) | FLUX.2 [klein] 4B | 4.5 to 6 s |
| one picture from a reference (character, anchored series) | FLUX.2 [klein] 4B | 16 to 24 s |
| one 1024x1024 picture | SDXL base 1.0, 25 steps | 13.7 s (17.8 s first) |
| one picture in the Gemini app | through Ego Lite | 31.0 s, 33.8 s (two runs) |

Measure your own with `npx connect-ai-image doctor --bench`.

## Three ways to draw

| Engine | Cost | When |
|---|---|---|
| `comfy` (default) | 0 won, works offline | your own ComfyUI: FLUX.2 [klein] 4B, SDXL, Z-Image |
| `agent` | inside the agent plan you already pay for | your agent has an image tool. It gets one prompt file per picture and draws them |
| `browser` (or `ego`) | your own account | the Gemini app or ChatGPT, signed in in your browser: [ELDO](https://eldobrowser.com) when it is installed, else Ego Lite. A few pictures per run; no bulk runs, no getting around a site's limits |

Paid image APIs are off, and there is no switch to turn them on.

## Stopped before drawing

- A real person or a look-alike. People are made-up characters only.
- Fake screenshots, fake reviews, made-up numbers.
- Words you did not write. Text inside a picture only comes from your own `--text`. YouTube thumbnails are a base with no text.

The guard stops prompts that ask for these before anything is drawn. After drawing, every picture is checked again: size, empty, black, broken, near-duplicates. Still look at faces, words and numbers yourself before you post.

## Where the results are

In `out/<date>_<name>/`: a folder per platform, `contact_sheet.jpg`, `report.md` (engine, model, seconds, licence), and `handoff/images.json`, which the AI Writing Agent and the AI Marketing Team pick up. You post after you have looked at the sheet. This agent never posts anything.

Want to look first, with no model? `npx github:wonseokjung/connect-ai-image demo`. No AI model runs in the demo. It replays pictures drawn earlier, and each one says which model drew it, on which computer, in how many seconds.

## Putting the service online later

`serve` only opens on your own computer by default. Putting it on the internet is a separate step, done only when you say yes. When you ask your agent, ask for three things with it: sign-in, a daily limit per person, and keeping the drawing computer (ComfyUI) unreachable from outside. Site accounts (the ego engine) are for personal use, never for a service.

<!-- team:start -->
## CONNECT AI LAB's AI Agent Team (14) · ELDO Browser

I build AI agents in the open, one by one. Grab the one you need, or browse and hire all 14 with [ELDO Browser](https://eldobrowser.com) and [`wonseokjung/eldo`](https://github.com/wonseokjung/eldo) (`npx github:wonseokjung/eldo`).

<table>
<tr><td width="34%" valign="top"><b>ELDO Browser · Open-Source Hub</b><br><a href="https://eldobrowser.com"><code>eldobrowser.com</code></a> · <a href="https://github.com/wonseokjung/eldo"><code>eldo</code></a></td><td valign="top">The free Browser for AI Agents (Apple Notarized macOS &amp; Windows). Sign in once; AI agents work in isolated gold spaces and hand off auth and payments to you.</td></tr>
<tr><td width="34%" valign="top"><b>AI autonomous company HQ</b><br><a href="https://github.com/wonseokjung/connect-ai-autonomous-company"><code>connect-ai-autonomous-company</code></a></td><td valign="top">Local AI company OS connecting your life, AI agents, automations, and ELDO browser.</td></tr>
<tr><td width="34%" valign="top"><b>AI Developer Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-developer"><code>connect-ai-developer</code></a></td><td valign="top">One sentence in, a service with sign-up, database, test payments, GitHub and deploy plans out.</td></tr>
<tr><td width="34%" valign="top"><b>AI Accounting Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-accountant"><code>connect-ai-accountant</code></a></td><td valign="top">Receipts, 홈택스, card and bank in. A monthly sheet and a package for your tax accountant out.</td></tr>
<tr><td width="34%" valign="top"><b>AI Marketing Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-marketer"><code>connect-ai-marketer</code></a></td><td valign="top">8 AI teammates handling replies, social listening and YouTube uploads 24/7 in your browser.</td></tr>
<tr><td width="34%" valign="top"><b>AI Writing Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-writer"><code>connect-ai-writer</code></a></td><td valign="top">Give it one video or topic; it researches and writes platform posts in your voice, with pictures.</td></tr>
<tr><td width="34%" valign="top"><b>AI Business Analysis Agent</b><br><a href="https://github.com/wonseokjung/reversebusiness"><code>reversebusiness</code></a></td><td valign="top">Give it a website URL, and it breaks down how that business makes money and designs your version.</td></tr>
<tr><td width="34%" valign="top"><b>AI Image Agent</b> · <b>this one</b><br><a href="https://github.com/wonseokjung/connect-ai-image"><code>connect-ai-image</code></a></td><td valign="top">Free-first local ComfyUI + FLUX or logged-in browser image series for every platform.</td></tr>
<tr><td width="34%" valign="top"><b>AI Presentation Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-slides-web"><code>connect-ai-slides-web</code></a></td><td valign="top">Turn a few lines or an old PPT into a motion-first 3D web deck and a real PowerPoint (.pptx) file.</td></tr>
<tr><td width="34%" valign="top"><b>AI Web 3D Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-three"><code>connect-ai-three</code></a></td><td valign="top">Say it, get an interactive Three.js 3D web page and a frame-exact film from one spec.</td></tr>
<tr><td width="34%" valign="top"><b>AI Motion Graphics Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-motion"><code>connect-ai-motion</code></a></td><td valign="top">Give it a few lines of text, and it makes a 16:9 and 9:16 motion graphics video. No footage needed.</td></tr>
<tr><td width="34%" valign="top"><b>AI Video Editing Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-video-motion"><code>connect-ai-video-motion</code></a></td><td valign="top">Give it your video, and it puts 80 body-aware motion graphics in the empty space around you.</td></tr>
<tr><td width="34%" valign="top"><b>AI XR Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-xr"><code>connect-ai-xr</code></a></td><td valign="top">Give it one sentence, and it makes a WebXR app for Meta Quest passthrough AR, VR, and desktop.</td></tr>
<tr><td width="34%" valign="top"><b>AI Product Photo Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-product-photo"><code>connect-ai-product-photo</code></a></td><td valign="top">Drop phone product photos in a folder and get platform-ready studio shots keeping real sharp labels.</td></tr>
<tr><td width="34%" valign="top"><b>AI Localization Agent</b><br><a href="https://github.com/wonseokjung/connect-ai-localizer"><code>connect-ai-localizer</code></a></td><td valign="top">Rewrite your Korean post or subtitles natively for English, Japanese and Spanish in your own voice.</td></tr>
</table>
<!-- team:end -->

---

All commands and options: [docs/guide.md](docs/guide.md).

Licence: MIT + Commons Clause. The code is open (source-available) and cannot be sold. Use it, change it and share it for your own business and channel; the pictures you make are yours. If you sell pictures, also check the licence of the model that drew them: FLUX.2 [klein] 4B is Apache-2.0, SDXL is OpenRAIL++ (with use restrictions), and pictures from a site follow that site's terms. `report.md` lists it per picture. The one thing you cannot do: sell this tool itself, or a paid service or course whose value comes entirely or mostly from it. See LICENSE, and [NOTICE.md](NOTICE.md) for the programs and models it works with.

I teach how to build tools like this with your own AI agent in [Visual Vibe Coding](https://www.aicitybuilders.com/vibecoding).

<table><tr>
<td width="140" valign="top"><img src="docs/brand/jay.jpg" width="128" alt="AI Mentor Jay"></td>
<td valign="top"><b>Made by AI Mentor Jay</b> · CONNECT AI LAB<br>
More AI agents are coming, one open-source release at a time. I show how I build each one on YouTube and in my course.<br>
<a href="https://www.youtube.com/@CONNECT-AI-LAB">YouTube</a> · <a href="https://www.aicitybuilders.com/vibecoding">Visual Vibe Coding</a> · <a href="https://github.com/wonseokjung">More open source</a></td>
</tr></table>
