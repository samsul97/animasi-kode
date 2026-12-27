import { describe, expect, it } from 'vitest'
import type { TimedCharacter } from '../src/engine'
import { LEAD_IN, LINE_GAP } from '../src/engine/timeline'
import { SpeechCache } from '../src/voice/speech-cache'
import { buildTiming, groupWords } from '../src/voice/timing'

const speak = (sentence: string): TimedCharacter[] =>
  [...sentence].map((character, index) => ({
    character,
    start: index / 10,
    end: (index + 1) / 10,
  }))

describe('groupWords', () => {
  it('joins characters and keeps when each word starts', () => {
    expect(groupWords(speak('hi you'))).toEqual([
      { text: 'hi', start: 0 },
      { text: 'you', start: 0.3 },
    ])
  })
})

describe('buildTiming', () => {
  it('shifts every line to its place in the video', () => {
    const script = [
      { scene: 'only', text: 'hi you' },
      { scene: 'only', text: 'bye' },
    ]
    const [first, second] = buildTiming(script, [speak('hi you'), speak('bye')])
    expect(first).toMatchObject({ start: LEAD_IN, end: LEAD_IN + 0.6 })
    expect(second?.start).toBeCloseTo(LEAD_IN + 0.6 + LINE_GAP)
    expect(second?.words[0]).toEqual({ text: 'bye', start: second?.start })
  })
})

describe('SpeechCache', () => {
  it('reuses audio only when model, voice and text are all the same', () => {
    const parts = { model: 'm', voiceId: 'v', text: 'hello' }
    expect(SpeechCache.keyFor({ ...parts })).toBe(SpeechCache.keyFor(parts))
    expect(SpeechCache.keyFor({ ...parts, text: 'hello!' })).not.toBe(SpeechCache.keyFor(parts))
    expect(SpeechCache.keyFor({ ...parts, voiceId: 'w' })).not.toBe(SpeechCache.keyFor(parts))
  })
})
