import { layOutLines } from '../engine/timeline'
import type { RecordedLine, ScriptLine, TimedCharacter, TimedWord } from '../engine/types'

export function groupWords(characters: TimedCharacter[]): TimedWord[] {
  const words: TimedWord[] = []
  let insideWord = false
  for (const { character, start } of characters) {
    if (/\s/.test(character)) {
      insideWord = false
      continue
    }
    const current = words.at(-1)
    if (insideWord && current) current.text += character
    else words.push({ text: character, start })
    insideWord = true
  }
  return words
}

const round = (seconds: number) => Math.round(seconds * 1000) / 1000

/** Places each recorded line on the video timeline. `recordings` holds times relative to 0. */
export function buildTiming(script: ScriptLine[], recordings: TimedCharacter[][]): RecordedLine[] {
  const lengthOf = (index: number) => recordings[index]?.at(-1)?.end ?? 0
  return layOutLines(script, (_, index) => lengthOf(index)).map(({ text, start, end }, index) => {
    const characters = (recordings[index] ?? []).map((character) => ({
      character: character.character,
      start: round(start + character.start),
      end: round(start + character.end),
    }))
    return { text, start: round(start), end: round(end), words: groupWords(characters), characters }
  })
}
