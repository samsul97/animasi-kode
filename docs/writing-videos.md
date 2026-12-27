# Writing videos

A video is a file called `video.ts` that exports `defineVideo({...})`. The canvas is 1080 x 1920 unless you set `size`.

## Script

`script` is a list of spoken lines. Lines of one scene must stay together.

| Field     | Meaning                                                               |
| --------- | --------------------------------------------------------------------- |
| `scene`   | Which entry of `scenes` is on screen                                  |
| `text`    | The sentence. Write numbers as words so they are pronounced correctly |
| `speaker` | Who talks. Defaults to `narrator`                                     |
| `pause`   | Extra silence after the line, in seconds                              |

## Scenes

Each scene is a function that returns SVG markup for one moment. It receives:

| Value      | Meaning                                         |
| ---------- | ----------------------------------------------- |
| `time`     | Seconds since the video started                 |
| `scene`    | `start` and `end` of this scene                 |
| `line(0)`  | The first spoken line of this scene, and so on  |
| `timeline` | The whole video, needed by characters that talk |

The same `time` must always give the same picture. That is what makes a video repeatable, and lets you jump to any moment in the preview.

## Movement

| Function                           | Result                                                    |
| ---------------------------------- | --------------------------------------------------------- |
| `wordStart(line(0), 'two')`        | When that word is spoken. A third argument picks a repeat |
| `pop(time, start)`                 | 0 to 1 with a small bounce. Use it for `scale`            |
| `fadeIn(time, start, duration)`    | 0 to 1, smoothly                                          |
| `visibleBetween(time, start, end)` | 1 inside the range, 0 outside, soft edges                 |
| `lerp(from, to, progress)`         | A value between two others                                |
| `sway(time, amount, speed, phase)` | Gentle idle movement                                      |

## Drawing

| Function                                          | Result                                               |
| ------------------------------------------------- | ---------------------------------------------------- |
| `text(content, { x, y, size, color, outline })`   | Text. `font` is `display` or `body`                  |
| `group(markup, { x, y, scale, rotate, opacity })` | Moves or resizes a drawing. Draw it around 0,0 first |
| `wrapText(content, 26)`                           | Splits a long sentence into rows                     |
| `blob({ time, timeline, speaker, x, y, color })`  | A simple character whose mouth follows the voice     |

For your own character, draw the body around 0,0 and pick a mouth with `mouthShapeAt(timeline, time, speaker)`. It returns `rest`, `closed`, `small`, `wide`, `round` or `open`. `src/engine/characters.ts` shows how `blob` does it.

## Captions

Captions are added automatically. Change them with `captions: { background, spokenColor, upcomingColor, fontSize, bottom }`, or turn them off with `captions: false`.

## When the check finds a problem

| Rule              | Fix                                                |
| ----------------- | -------------------------------------------------- |
| `off-screen`      | Make the text smaller, or split it with `wrapText` |
| `overflows-shape` | Widen the shape behind the text                    |
| `too-brief`       | Show the text earlier, or remove it                |
| `overlapping`     | Hide the old text before showing the new one       |
| `covered`         | Draw the text last                                 |
| `low-contrast`    | Darken the text, or give it an `outline`           |
| `caption-cut-off` | Add a `pause` to that line                         |

Some text breaks a rule on purpose. Mark the element or its group with `data-check`:

- `ignore`: decoration that nobody needs to read
- `background`: scenery such as a shop sign, which may be cropped or covered
- `overlap`: deliberately drawn over other text
