# Engines, your computer, models and workflows

## "내 컴퓨터는?"
`IMG doctor` answers first: OS, chip or graphics card, memory, free disk, Node, then ComfyUI and the model files it can see, with the licence of each. `--bench` draws two 1024x1024 pictures per model and saves the seconds.

## Engines (free first)
- `comfy` (default): the user's own ComfyUI, 0 won, offline. `--comfy-url` or env `COMFY_URL`. `--model flux2|zimage|sdxl` or a file name.
- `agent`: the coding agent's own image tool. The first run writes `_agent/jobs.json` (prompt, size, `save_as`). Draw each one with your image tool, save it exactly at `save_as`, run the same command again. If you have no image tool, say so and use comfy.
- `browser` (also `ego`): image sites the user is signed in to, in CONNECT AI Browser (first) or Ego Lite. `--engine browser --site gemini` or `chatgpt`; `CONNECT_AI_BROWSER=cab|ego` picks the browser. A few pictures per run. Signed out: the kit stops and the browser shows the sign-in page (in CONNECT AI Browser with the gold banner); the user signs in by themselves, then the same command runs again. The report says which site made each picture; follow that site's terms.
- Paid image APIs: off.

## Which model
`IMG models` shows three picks for this computer with the licence, download size and speed, and a live Hugging Face list. Licences: "commercial OK" comes from the model card tag; "read the licence" means a custom one. Never call a non-commercial model OK for selling pictures.
`IMG models get <id> --comfy-dir <ComfyUI folder>` shows the files and sizes from the official repo. It downloads only with `--yes`. Ask the user first and say the size.

## Workflows
`IMG workflow --model sdxl --test` builds the ComfyUI workflow (API format) for the model family, checks every node and file against the running ComfyUI, saves the JSON, and draws one test. The JSON opens in ComfyUI.

## When nothing draws
Run `IMG doctor`. ComfyUI not answering: start it. No model: `IMG models`. A family not ready: its files are missing (doctor lists them). Still stuck: use `--engine agent`.
