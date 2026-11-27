# connect-ai-image guide

Every command runs as `npx connect-ai-image <command>` (or `npx github:wonseokjung/connect-ai-image <command>` before npm). After `install-skill` your agent runs them for you.

## Start
| Command | What it does |
|---|---|
| `doctor [--comfy-url URL] [--bench]` | Your computer (OS, chip or graphics card, memory, free disk), Node, ComfyUI, the model files it can see and their licence, agents, CONNECT AI Browser and Ego Lite. `--bench` draws two 1024x1024 pictures per model and saves the seconds to `~/.connect-ai/connect-ai-image/bench.json`. |
| `demo` | The whole flow with no model: the guard on five prompts, then nine platform sizes from pictures drawn earlier (replayed, and the report says so). |
| `models [words]` | Three models that fit this computer, with licence, download size and speed, plus a live Hugging Face list (text-to-image, by downloads, licence from each card). |
| `models get <id> --comfy-dir <folder> [--yes]` | Files, sizes and the official repo. Downloads only with `--yes`. |
| `workflow [--model flux2\|zimage\|sdxl] [--test] [--out file.json]` | Builds the ComfyUI workflow (API format), checks every node and file against your running ComfyUI, saves it, and with `--test` draws one picture. |

## Draw
| Command | What it does |
|---|---|
| `draw "subject" --for <sizes> [--style s] [--n 2] [--text "words"]` | One drawing per shape, cut to every size you asked for. |
| `series items.txt --style s --for <sizes> [--anchor]` | One style sheet, many pictures. `--anchor`: the first picture guides the rest. |
| `character file.json --scenes "a; b; c" --for <sizes>` | A made-up character (`"fictional": true`): reference sheet first, then each scene from it. |
| `restyle photo.jpg --style s [--for <sizes>]` | Same layout, another look. |
| `resize photo.jpg --for <sizes> [--contain \| --extend]` | Crop by code (no AI), fit with bars, or `--extend`: the AI redraws the same scene in the new shape (close, not pixel-exact). |
| `check <folder or files> [--for <size>]` | Size, empty, black or white, broken, near-duplicates. |
| `sheet <run folder>` | Make the contact sheet again. |
| `guard "prompt"` | What the guard would stop, without drawing. |
| `platforms`, `styles` | The sizes and style sheets. |

Sizes (`--for`): `naver_blog` 966x644, `threads` 1080x1350, `x` 1600x900, `linkedin` 1200x627, `instagram_feed` 1080x1350, `instagram_square` 1080x1080, `instagram_story` 1080x1920, `youtube_thumb` 1280x720 (no text), `shorts` 1080x1920, `all`, or `WxH`. Only the YouTube size is checked against the platform's help page; check the others on the platform before a big run.

## Engines
| Flag | |
|---|---|
| `--engine comfy` (default) | Your ComfyUI. `--comfy-url` or env `COMFY_URL` (default `http://127.0.0.1:8188`). `--model flux2\|zimage\|sdxl` or a file name. `--seed`, `--steps`. |
| `--engine agent` | Writes `_agent/jobs.json`. Your agent draws each picture with its own image tool and saves it at `save_as`. Run the same command again. |
| `--engine browser --site gemini\|chatgpt` | Draws in the site you are signed in to in CONNECT AI Browser (cab, as the agent `image`), or Ego Lite when cab is not installed (`--engine ego` is the same; `CONNECT_AI_BROWSER=cab\|ego` picks one), a few pictures per run, in one new task space that is closed at the end. Signed out: stops and hands you the page. |

## Work with other employees
| Command | What it does |
|---|---|
| `writer <writer run> [--sections]` | Writes `image-plan.json`: one slot per `[image: gen ...]` line, and with `--sections` per `##` section or `---` part with no picture. Write a `prompt` in each. |
| `writer <writer run> --draw [--style s]` | Draws the slots at the writer's sizes, saves them in `source/files/`, writes `[image: file ...]` into `post.md` (old copy: `post.before-image.md`). Then run the writer's `build`. |
| `hook --out {out} --w {w} --h {h} [--style s]` | For connect-ai-writer's `imageHook.command`: the prompt on stdin, one PNG out. |
| `handoff/images.json` | In every run folder, for connect-ai-writer and connect-ai-marketer. Each picture says `ai_generated`, engine, model and licence. `posted` is always false. |

## Service
`serve [--port 8787] [--host 127.0.0.1] [--out folder]`: one page and `POST /api/draw` (`{prompt, style, size, image?}`). The guard runs first; one job at a time; pictures in `out/service/`.

## Install the skill
`install-skill [--agent claude|codex|antigravity|cursor] [--dir folder] [--project] [--dry-run]`, `uninstall-skill`. The kit is copied to `~/.connect-ai/connect-ai-image/<version>/` and the skill file points there.
