import { measureStage } from '../checks/measure-stage'
import { CAPTION_HOLD } from '../engine/captions'
import './bridge'
import { attachControls } from './controls'
import { loadVideo } from './load-video'

async function start() {
  const parameters = new URLSearchParams(location.search)
  const video = await loadVideo(parameters.get('video') ?? 'examples/counting')
  const { size, timeline, renderFrame } = video

  const stage = document.querySelector<SVGSVGElement>('#stage')
  if (!stage) throw new Error('The player page has no stage.')
  stage.setAttribute('viewBox', `0 0 ${size.width} ${size.height}`)
  document.title = video.title

  const showFrame = (time: number) => {
    stage.innerHTML = renderFrame(time)
  }
  await Promise.all([document.fonts.load('800 40px display'), document.fonts.load('800 40px body')])
  showFrame(0)
  if (parameters.get('mode') !== 'record') attachControls(timeline.duration, showFrame)

  window.player = {
    size,
    duration: timeline.duration,
    sentences: timeline.lines.map(({ text, start, end }) => ({
      text,
      start,
      end: end + CAPTION_HOLD,
    })),
    showFrame,
    measureFrame: (time) => {
      showFrame(time)
      return measureStage(stage)
    },
  }
}

start().catch((error: unknown) => {
  window.playerError = error instanceof Error ? error.message : String(error)
  document.body.textContent = window.playerError
})
