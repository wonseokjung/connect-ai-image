# Pictures for a connect-ai-writer post

The writer makes pictures from the user's real material first. This employee fills the gaps with AI pictures.

1. `IMG writer <writer run folder> --sections` writes `image-plan.json`: one slot per `[image: gen ...]` line, and (with `--sections`) one per `##` section or `---` part that has no picture yet.
2. Write a `"prompt"` in each slot: a picture to SEE that fits the section (things, place, light). No real people, no screenshots, no numbers, no words.
3. `IMG writer <run> --draw --style <style>` draws them at the writer's sizes, saves them in `<run>/source/files/`, and writes `[image: file NAME "alt"]` into each `post.md` (the old one is kept as `post.before-image.md`).
4. Run the writer's `build` on the same folder. The preview now has the pictures.

Image hook: in the user's own `~/.connect-ai/connect-ai-writer/writer.config.json` they can set `imageHook.command` to `IMG hook --out {out} --w {w} --h {h}` (with `--style`). Only the user turns this on.
Every picture is marked `ai_generated` in `source/files/connect-ai-image.json` and in `handoff/images.json`, so connect-ai-marketer can say so when posting.
