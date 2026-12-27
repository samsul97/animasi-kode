import { once } from 'node:events'
import fs from 'node:fs'
import type { Page } from 'playwright'
import { startFfmpeg, waitForExit } from './ffmpeg'

const FRAMES_PER_SECOND = 30
/** Loudness most social platforms normalise to. */
const LOUDNESS = 'loudnorm=I=-14:TP=-1.5:LRA=11,apad'

interface RecordOptions {
  duration: number
  dialogueFile: string
  outputFile: string
  onProgress?: (share: number) => void
}

export const showFrame = (page: Page, time: number) =>
  page.evaluate((value) => window.player?.showFrame(value), time)

const audioArguments = (dialogueFile: string) =>
  fs.existsSync(dialogueFile)
    ? { input: ['-i', dialogueFile], filter: ['-af', LOUDNESS] }
    : { input: ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'], filter: [] }

/** Screenshots every frame and streams them straight into ffmpeg. */
export async function recordVideo(page: Page, options: RecordOptions): Promise<void> {
  const { duration, dialogueFile, outputFile, onProgress } = options
  const audio = audioArguments(dialogueFile)
  const encoder = startFfmpeg([
    ...['-f', 'image2pipe', '-framerate', String(FRAMES_PER_SECOND), '-i', '-'],
    ...audio.input,
    ...['-map', '0:v', '-map', '1:a', '-t', String(duration)],
    ...audio.filter,
    ...['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-tune', 'animation'],
    ...['-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart'],
    outputFile,
  ])
  const finished = waitForExit(encoder)

  const frameCount = Math.round(duration * FRAMES_PER_SECOND)
  for (let frame = 0; frame < frameCount; frame += 1) {
    await showFrame(page, frame / FRAMES_PER_SECOND)
    const image = await page.screenshot({ type: 'jpeg', quality: 95 })
    if (!encoder.stdin.write(image)) await Promise.race([once(encoder.stdin, 'drain'), finished])
    if (frame % FRAMES_PER_SECOND === 0) onProgress?.(frame / frameCount)
  }
  encoder.stdin.end()
  await finished
}
