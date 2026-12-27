import type { RecordedLine, Scene, ScriptLine, TimedLine, Timeline } from './types'

export const LEAD_IN = 0.6
export const LINE_GAP = 0.3
export const SCENE_GAP = 0.5
const TAIL = 1.2
/** Scenes cut slightly before their first word, so the picture is ready when it is spoken. */
const SCENE_CUT_LEAD = 0.35
const SYLLABLES_PER_SECOND = 4.2
const MIN_LINE_DURATION = 1

const normalizeWord = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

/** Counts vowel groups, plus digits, which take longer to say than they look. */
const countSyllables = (text: string) =>
  (text.toLowerCase().match(/[aeiouy]+/g)?.length ?? 0) + (text.match(/\d/g)?.length ?? 0) * 1.5

/** Places lines one after another. `durationOf` says how long each one takes. */
export function layOutLines(
  script: ScriptLine[],
  durationOf: (line: ScriptLine, index: number) => number,
): TimedLine[] {
  let cursor = LEAD_IN
  return script.map((line, index) => {
    if (index > 0 && line.scene !== script[index - 1]?.scene) cursor += SCENE_GAP
    const start = cursor
    const end = start + durationOf(line, index)
    const pause = line.pause ?? 0
    cursor = end + LINE_GAP + pause
    return {
      scene: line.scene,
      text: line.text,
      speaker: line.speaker ?? 'narrator',
      pause,
      start,
      end,
    }
  })
}

const estimateLines = (script: ScriptLine[]) =>
  layOutLines(script, (line) =>
    Math.max(MIN_LINE_DURATION, countSyllables(line.text) / SYLLABLES_PER_SECOND),
  )

function applyRecording(script: ScriptLine[], recording: RecordedLine[]): TimedLine[] {
  const matches =
    recording.length === script.length &&
    recording.every((line, index) => line.text === script[index]?.text)
  if (!matches) {
    throw new Error('The recorded voice no longer matches the script. Run `npm run voice` again.')
  }
  return estimateLines(script).map((line, index) => ({ ...line, ...recording[index] }))
}

function groupScenes(lines: TimedLine[], duration: number): Scene[] {
  const scenes: Scene[] = []
  for (const line of lines) {
    const current = scenes.at(-1)
    if (current?.id === line.scene) {
      current.lines.push(line)
      continue
    }
    if (scenes.some((scene) => scene.id === line.scene)) {
      throw new Error(`Scene "${line.scene}" appears twice. Keep its lines together.`)
    }
    const start = current ? line.start - SCENE_CUT_LEAD : 0
    if (current) current.end = start
    scenes.push({ id: line.scene, start, end: duration, lines: [line] })
  }
  return scenes
}

/** Uses the recorded voice when there is one, otherwise estimates timing from syllables. */
export function createTimeline(script: ScriptLine[], recording?: RecordedLine[]): Timeline {
  if (script.length === 0) throw new Error('The script is empty.')
  const lines = recording ? applyRecording(script, recording) : estimateLines(script)
  const duration = Math.round(((lines.at(-1)?.end ?? 0) + TAIL) * 100) / 100
  return { lines, scenes: groupScenes(lines, duration), duration }
}

/**
 * The moment a word starts being spoken. Tie visuals to words instead of seconds and they stay
 * in sync when the voice changes. `occurrence` picks a later repeat, counting from 0.
 */
export function wordStart(line: TimedLine, word: string, occurrence = 0): number {
  const target = normalizeWord(word)
  const words = line.words ?? estimateWords(line)
  const match = words.filter((candidate) => normalizeWord(candidate.text) === target)[occurrence]
  if (!match) throw new Error(`"${word}" is not in the line "${line.text}".`)
  return match.start
}

export function estimateWords(line: TimedLine) {
  let offset = 0
  return line.text.split(' ').map((text) => {
    const start = line.start + ((line.end - line.start) * offset) / line.text.length
    offset += text.length + 1
    return { text, start }
  })
}
