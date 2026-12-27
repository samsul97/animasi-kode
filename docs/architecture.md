# Architecture

## One idea: a frame is a function of time

`createVideo` turns a definition into `renderFrame(time)`, which returns SVG markup. Nothing else decides what is on screen. This gives us:

- **Repeatable recordings.** Frame 412 looks the same today and tomorrow.
- **Free seeking.** The preview jumps to any moment without playing up to it.
- **Tests without a browser.** The engine is plain functions on strings and numbers.

The price is that scenes cannot use CSS animations, timers or random numbers.

## From script to MP4

```
video.ts ──> createTimeline ──> renderFrame(time) ──> player page ──> check ──> screenshots ──> ffmpeg
                  ▲
        voice/timing.json (optional)
```

1. `createTimeline` decides when every line and word happens. It uses the recorded voice when there is one, otherwise it estimates from syllables. Scenes never know the difference.
2. The player page puts the markup into one `<svg>` and exposes `window.player` to the command line.
3. The check measures ten frames per second in the browser (`measure-stage.ts`), then judges the measurements in Node (`find-problems.ts`). The judging part has no browser code, so it is unit tested.
4. The recorder takes a screenshot per frame and streams it into ffmpeg, so frames never touch the disk.

## Boundaries

- `src/engine` imports nothing from Node or the browser.
- `src/checks/measure-stage.ts` and `src/player` run in the browser. Everything else runs in Node.
- Errors a user can fix are `UserError`. The command line prints their message without a stack trace.

## Decisions

- **SVG strings instead of a component framework.** Easy to generate, easy to compare in tests, and there is nothing to keep in sync between frames.
- **Screenshots instead of screen recording.** Slower than real time, but no frame is ever dropped on a slow machine.
- **Voice lines are cached by model, voice and text.** Changing one sentence never pays for the others again.
