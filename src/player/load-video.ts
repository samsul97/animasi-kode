import { createVideo, type RecordedLine, type Video, type VideoDefinition } from '../engine'

const definitions = import.meta.glob<{ default: VideoDefinition }>([
  '/examples/*/video.ts',
  '/videos/*/video.ts',
])
const recordings = import.meta.glob<{ default: RecordedLine[] }>([
  '/examples/*/voice/timing.json',
  '/videos/*/voice/timing.json',
])

/** `folder` is the path from the project root, for example `examples/counting`. */
export async function loadVideo(folder: string): Promise<Video> {
  const definition = definitions[`/${folder}/video.ts`]
  if (!definition) throw new Error(`No video.ts in "${folder}".`)
  const recording = await recordings[`/${folder}/voice/timing.json`]?.()
  return createVideo((await definition()).default, recording?.default)
}
