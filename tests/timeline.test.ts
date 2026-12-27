import { describe, expect, it } from 'vitest'
import { createTimeline, LEAD_IN, LINE_GAP, SCENE_GAP, wordStart } from '../src/engine/timeline'
import type { RecordedLine, ScriptLine } from '../src/engine/types'

const script: ScriptLine[] = [
  { scene: 'intro', text: 'I have three oranges.' },
  { scene: 'intro', text: 'Then I get two more.', pause: 1 },
  { scene: 'outro', text: 'Five, five in total.' },
]

const lineAt = (index: number) => {
  const line = createTimeline(script).lines[index]
  if (!line) throw new Error(`No line ${index}`)
  return line
}

describe('createTimeline', () => {
  it('leaves room before, between and after lines', () => {
    const first = lineAt(0)
    const second = lineAt(1)
    const third = lineAt(2)
    expect(first.start).toBe(LEAD_IN)
    expect(second.start).toBeCloseTo(first.end + LINE_GAP)
    expect(third.start).toBeCloseTo(second.end + LINE_GAP + 1 + SCENE_GAP)
  })

  it('covers the whole video with scenes that touch', () => {
    const { scenes, duration } = createTimeline(script)
    expect(scenes.map(({ id }) => id)).toEqual(['intro', 'outro'])
    expect(scenes[0]?.start).toBe(0)
    expect(scenes[0]?.end).toBe(scenes[1]?.start)
    expect(scenes[1]?.end).toBe(duration)
  })

  it('rejects a scene that comes back later', () => {
    const scattered = [...script, { scene: 'intro', text: 'Again?' }]
    expect(() => createTimeline(scattered)).toThrow('appears twice')
  })

  it('rejects a recording made from an older script', () => {
    const outdated: RecordedLine[] = [{ text: 'Old', start: 0, end: 1, words: [], characters: [] }]
    expect(() => createTimeline(script, outdated)).toThrow('npm run voice')
  })
})

describe('wordStart', () => {
  it('finds a word whatever its case or punctuation', () => {
    const line = lineAt(0)
    const start = wordStart(line, 'Oranges')
    expect(start).toBeGreaterThan(wordStart(line, 'three'))
    expect(start).toBeLessThan(line.end)
  })

  it('finds later occurrences', () => {
    expect(wordStart(lineAt(2), 'five', 1)).toBeGreaterThan(wordStart(lineAt(2), 'five'))
  })

  it('explains which word is missing', () => {
    expect(() => wordStart(lineAt(0), 'apples')).toThrow('"apples" is not in the line')
  })

  it('prefers recorded times over estimates', () => {
    const line = { ...lineAt(0), words: [{ text: 'three', start: 42 }] }
    expect(wordStart(line, 'three')).toBe(42)
  })
})
