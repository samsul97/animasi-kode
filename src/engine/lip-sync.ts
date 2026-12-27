import type { TimedLine, Timeline } from './types'

export type MouthShape = 'rest' | 'closed' | 'small' | 'wide' | 'open' | 'round'

const isSpeaking = (line: TimedLine, time: number, speaker?: string) =>
  time >= line.start && time <= line.end && (!speaker || line.speaker === speaker)

function characterAt(line: TimedLine, time: number): string {
  if (line.characters) {
    return line.characters.find(({ start, end }) => time >= start && time <= end)?.character ?? ' '
  }
  const progress = (time - line.start) / (line.end - line.start)
  return line.text[Math.floor(progress * line.text.length)] ?? ' '
}

/** Lips must meet on m, b and p. Viewers notice when they do not. */
export function mouthShapeFor(character: string): MouthShape {
  const letter = character.toLowerCase()
  if ('mbp'.includes(letter)) return 'closed'
  if (letter === 'a') return 'open'
  if ('ou'.includes(letter)) return 'round'
  if ('eiy'.includes(letter)) return 'wide'
  return /\p{L}/u.test(letter) ? 'small' : 'rest'
}

export function mouthShapeAt(timeline: Timeline, time: number, speaker?: string): MouthShape {
  const line = timeline.lines.find((candidate) => isSpeaking(candidate, time, speaker))
  return line ? mouthShapeFor(characterAt(line, time)) : 'rest'
}
