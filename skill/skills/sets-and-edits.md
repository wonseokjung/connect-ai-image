# Sets and edits

## A series that looks like one set
Write one subject per line in a text file (`id | subject` or just the subject). See `<kit>/examples/series/gold-hour-week.txt`.
`IMG series week.txt --style gold-hour-cafe --for instagram_feed,threads`
Add `--anchor` to make every picture follow the first one's look (same light and colours). Near-duplicates between different pictures are flagged.

## A made-up character, the same in every scene
Make a JSON like `<kit>/examples/characters/barista.json`. It must say `"fictional": true`; never base it on a real person.
`IMG character barista.json --scenes "opening the cafe at dawn; pouring latte art; closing the shutters" --for instagram_feed`
The kit draws a reference sheet first (front, side, back, close-ups), then every scene from that sheet. Show the sheet to the user before the scenes go out.

## Restyle a picture (same layout, another look)
`IMG restyle photo.jpg --style paper-cut --for instagram_square`
Only the user's own picture or one they have the rights to. A photo with a person in it: ask first, and never make it look like someone else.

## Other sizes
- `IMG resize photo.jpg --for shorts,x`: crop by code, no AI. The report says "code (no AI)".
- `--contain`: fit the whole picture with soft bars.
- `--extend`: the AI draws the same scene again in the new shape from the original. It is close, not pixel-exact; say so to the user.

## Check any folder
`IMG check <folder or files> [--for youtube_thumb]`: size, empty, black or white, broken, near-duplicates.
