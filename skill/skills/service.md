# AI Image Studio: a small local service

`IMG serve` starts a page and one endpoint on `http://127.0.0.1:8787/`:
- the page: a prompt (or the user's picture to restyle), a style, sizes, and the results with engine and seconds;
- `POST /api/draw` with JSON `{prompt, style, size, image?}` (image = a data URL). Answers `{images: [{url, w, h, engine, model, seconds, status}]}`.
The guard runs before anything is drawn. One job at a time. Pictures are saved in `out/service/<time>/`.

Only on this computer by default. `--host 0.0.0.0` lets other computers on the same network use it: only on a network the user trusts.
Putting it on the internet is a separate step and only with the user's OK; see "Deploy later" in the README. Never deploy it by yourself.
