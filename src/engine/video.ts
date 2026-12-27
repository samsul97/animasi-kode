import { renderCaptions } from './captions'
import { createTimeline } from './timeline'
import type { RecordedLine, Timeline, VideoDefinition } from './types'

export const PORTRAIT = { width: 1080, height: 1920 }

export interface Video {
  title: string
  size: { width: number; height: number }
  timeline: Timeline
  /** SVG markup for one moment. The same time always gives the same picture. */
  renderFrame: (time: number) => string
}

/** Gives editors type checking for a video file. */
export const defineVideo = (definition: VideoDefinition) => definition

export function createVideo(definition: VideoDefinition, recording?: RecordedLine[]): Video {
  const { title, script, scenes, size = PORTRAIT, captions = {} } = definition
  const timeline = createTimeline(script, recording)

  for (const { id } of timeline.scenes) {
    if (!scenes[id]) throw new Error(`The script uses scene "${id}", but it is not in "scenes".`)
  }

  const renderFrame = (time: number) => {
    const scene = timeline.scenes.findLast(({ start }) => time >= start) ?? timeline.scenes[0]
    const renderScene = scene && scenes[scene.id]
    if (!renderScene) return ''
    const line = (index: number) => {
      const found = scene.lines[index]
      if (!found) throw new Error(`Scene "${scene.id}" has no line ${index}.`)
      return found
    }
    const picture = renderScene({ time, timeline, scene, line })
    return captions === false ? picture : picture + renderCaptions(timeline, time, size, captions)
  }

  return { title, size, timeline, renderFrame }
}
