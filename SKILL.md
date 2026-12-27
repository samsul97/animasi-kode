---
name: animate-with-code
description: Creates short vertical animated videos (Reels, TikTok, Shorts) from code, with captions and an optional voice-over. Use when the user asks for an animated video, an explainer, a lesson, or a product video made of drawings instead of camera footage.
---

# Animate with code

Every frame is computed from the time and recorded into an MP4. Run all npm commands from this skill's folder.

## Workflow

1. **Ask only what you need.** Topic, audience, and the one thing viewers should remember. For products, also the official name, sizes and facts. Never invent numbers, claims, prices or reviews.
2. **Write the script and get it approved before drawing.** 4 to 8 sentences, 15 to 40 seconds, in the user's language. Start with the problem. Show a table: sentence, and what is on screen.
3. **Set up once.** If `node_modules` is missing, run `npm install` and `npm run setup`.
4. **Start from the closest example.** `npm run new -- <name>` for a talking character, add `--from does-it-fit` for sizes and steps.
5. **Draw** in `videos/<name>/video.ts`, following [docs/writing-videos.md](docs/writing-videos.md). Design shapes and colors for this subject. Do not reuse the example character.
6. **Look at it.** Run `npm run stills -- <name>` and open every image. Add times around scene changes with `--at`. Fix what looks off.
7. **Record.** `npm run render -- <name>`. If it reports problems, fix the drawing. Do not add `data-check` marks just to get past the check.
8. **Hand over** the file location and length, and say so when there is no voice yet.

## Voice

Only when the user asks, because it costs money. Run `npm run voice -- <name>`, tell the user how many characters will be billed, and add `--yes` after they agree. Look at the stills again afterwards, since the timing changes. Details: [docs/voice.md](docs/voice.md). Never print an API key or store it outside `.env`.

## Rules that keep videos correct

- A scene depends on its arguments only. No `Math.random()`, `Date`, timers or state kept between frames.
- Tie visuals to words with `wordStart(line(0), 'word')`, not to seconds.
- Keep important text between y 200 and y 1500. Captions and app buttons use the rest.
- Do not imitate characters, logos or styles that belong to someone else.
