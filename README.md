# animate-with-code

[![CI](https://github.com/samsul97/animate-with-code/actions/workflows/ci.yml/badge.svg)](https://github.com/samsul97/animate-with-code/actions/workflows/ci.yml)

Write a script, draw the scenes as code, get a vertical MP4. No video editor, and no cost per video.

![Two example videos: counting oranges, and checking whether a desk fits in a room](docs/media/examples.gif)

It suits short explainers: lessons, how-to videos, size comparisons, tips.
[Baca dalam bahasa Indonesia](README.id.md).

## Use it with Claude Code

Open this folder in [Claude Code](https://claude.com/claude-code) and ask in plain words:

> Make a 20 second video about keeping onions fresh. Warm colors, with an onion as the character.

Claude reads [SKILL.md](SKILL.md), writes a script for you to approve, draws it, checks it and records it. To use it from any folder, clone the repository into `~/.claude/skills/animate-with-code`.

## Use it by hand

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run setup               # downloads the recording browser, once
npm run render -- counting  # writes output/counting.mp4
```

Start your own video from an example:

```bash
npm run new -- my-video
npm run preview -- my-video  # reloads every time you save
npm run render -- my-video
```

A video is one TypeScript file:

```ts
export default defineVideo({
  title: 'Onions',
  script: [{ scene: 'intro', text: 'Do your onions keep sprouting?' }],
  scenes: {
    intro: ({ time, line }) =>
      '<rect width="1080" height="1920" fill="#fff3d6"/>' +
      group(text('Sprouting?', { x: 0, y: 0, size: 140 }), {
        x: 540,
        y: 700,
        scale: pop(time, wordStart(line(0), 'sprouting')),
      }),
  },
})
```

Visuals are tied to words, not to seconds. Change the sentence or the voice and everything stays in sync. See [Writing videos](docs/writing-videos.md).

## Commands

| Command                                      | What it does                                                       |
| -------------------------------------------- | ------------------------------------------------------------------ |
| `npm run new -- <name> [--from does-it-fit]` | Copies an example into `videos/<name>`                             |
| `npm run preview -- <video>`                 | Plays it in the browser with a time slider                         |
| `npm run stills -- <video> --at 1,4,8`       | Saves single frames as images                                      |
| `npm run check -- <video>`                   | Finds text that is cut off, covered, too brief or hard to read     |
| `npm run render -- <video>`                  | Runs the check, then records 1080 x 1920 at 30 fps                 |
| `npm run voice -- <video> [--yes]`           | Shows what a voice-over costs, and creates it when you add `--yes` |

`render` refuses to record while `check` finds a problem.

## Voice

Videos work without a voice: captions appear and timing is estimated from syllables. For a voice-over, connect your own ElevenLabs account. See [Adding a voice](docs/voice.md).

## Limits

- It does not upload or schedule anything.
- It does not include music or sound effects.
- It is not meant for live footage or film-like images.

## Project layout

```
src/engine    timing, captions, lip sync and drawing helpers; no browser or Node code
src/player    the page that shows a video
src/checks    finds unreadable text in every frame
src/render    records the page with Playwright and ffmpeg
src/voice     ElevenLabs voice-over and its timing
src/cli       the commands above
examples      two finished videos to learn from
videos        your own videos, not tracked by git
```

[Architecture](docs/architecture.md) explains why it is built this way. [Contributing](CONTRIBUTING.md) covers the development setup.

## License

Code: [MIT](LICENSE). The bundled fonts, Baloo 2 and Plus Jakarta Sans, use the SIL Open Font License; the texts are next to the files in `src/player/fonts`.

Made by [Samsul Hadi](https://samsulhadiss.com).
