# Draw: one sentence, every platform size

1. Ask only what is missing: what to draw (things, place, light) and where it goes. Do not ask about models.
2. Write the subject as a picture you can SEE: objects, place, light, angle. No names of real people, no brands, no words in quotes.
3. Run:
   `IMG draw "a ceramic pour-over dripper on a wooden counter, morning window light" --for naver_blog,threads,instagram_feed --style gold-hour-cafe`
   - `--for`: naver_blog, threads, x, linkedin, instagram_feed, instagram_square, instagram_story, youtube_thumb, shorts, `all`, or `1200x800`.
   - `--style`: a style sheet from `IMG styles` (connect-ai-lab, gold-hour-cafe, paper-cut) or the user's own JSON file. Copy `<kit>/styles/gold-hour-cafe.json` to make one for their shop.
   - `--n 2` for two choices. `--text "OPEN"` only with the user's exact words.
   - One drawing is made per shape, then cut to each platform size, so 4:5 Threads and 4:5 Instagram share one drawing.
4. If the guard stops it, read the message to the user, change the prompt, run again. Never work around it.
5. Show `contact_sheet.jpg`. Green = checks passed, gold = look once, red = do not use. Read `report.md` for the engine, model and seconds.

YouTube thumbnail: `--for youtube_thumb` makes a base with no text and room for the title. The title and the face go on later in their own tool.
