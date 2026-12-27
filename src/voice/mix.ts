import { runFfmpeg } from '../render/ffmpeg'

/** Puts every recorded line at its start time and writes one audio file. */
export async function mixDialogue(clips: { file: string; start: number }[], outputFile: string) {
  const placed = clips.map(
    ({ start }, index) =>
      `[${index}:a]aresample=48000,adelay=${Math.round(start * 1000)}:all=1[clip${index}]`,
  )
  const labels = clips.map((_, index) => `[clip${index}]`).join('')
  const mix = `${labels}amix=inputs=${clips.length}:duration=longest:normalize=0[dialogue]`
  await runFfmpeg([
    ...clips.flatMap(({ file }) => ['-i', file]),
    ...['-filter_complex', [...placed, mix].join(';'), '-map', '[dialogue]'],
    ...['-ar', '48000', '-ac', '2', outputFile],
  ])
}
