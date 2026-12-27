import { describe, expect, it } from 'vitest'
import { contrastRatio, parseRgb } from '../src/checks/color'
import { findProblems, type TimedMeasurement } from '../src/checks/find-problems'
import { formatProblems } from '../src/checks/report'
import type { MeasuredText } from '../src/checks/types'

const STEP = 0.1
const DURATION = 5

const measured = (content: string, flags: Partial<MeasuredText> = {}): MeasuredText => ({
  content,
  isCaption: false,
  height: 40,
  offScreen: false,
  overflowsShape: false,
  covered: false,
  lowContrast: false,
  ...flags,
})

/** Builds a five second video where `textsAt` decides what is on screen. */
const record = (textsAt: (time: number) => MeasuredText[]): TimedMeasurement[] =>
  Array.from({ length: DURATION / STEP + 1 }, (_, index) => {
    const time = Math.round(index * STEP * 10) / 10
    return { time, texts: textsAt(time), overlaps: [] }
  })

const problemsIn = (textsAt: (time: number) => MeasuredText[], sentences = [] as never[]) =>
  findProblems(record(textsAt), { duration: DURATION, step: STEP, sentences })

describe('findProblems', () => {
  it('accepts a calm frame', () => {
    expect(problemsIn(() => [measured('Title')])).toEqual([])
  })

  it('reports text that stays off screen, with its time range', () => {
    const problems = problemsIn((time) => [
      measured('Title', { offScreen: time >= 1 && time <= 2 }),
    ])
    expect(problems).toEqual([{ rule: 'off-screen', content: 'Title', from: 1, to: 2 }])
  })

  it('ignores a problem that only lasts for a moment of animation', () => {
    expect(problemsIn((time) => [measured('Title', { offScreen: time === 1 })])).toEqual([])
  })

  it('reports text that vanishes before it can be read', () => {
    const problems = problemsIn((time) => (time >= 2 && time <= 2.2 ? [measured('Sale')] : []))
    expect(problems.map(({ rule }) => rule)).toEqual(['too-brief'])
  })

  it('treats a running number as one text', () => {
    expect(problemsIn((time) => [measured(`Score ${Math.floor(time * 5)}`)])).toEqual([])
  })

  it('reports a caption whose last word never shows', () => {
    const sentences = [{ text: 'See you soon', start: 1, end: 2 }]
    const options = { duration: DURATION, step: STEP, sentences }
    const cut = record(() => [measured('See you', { isCaption: true })])
    const complete = record(() => [measured('See you soon', { isCaption: true })])
    expect(findProblems(cut, options)[0]?.rule).toBe('caption-cut-off')
    expect(findProblems(complete, options)).toEqual([])
  })
})

describe('colors', () => {
  it('measures contrast like WCAG', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21)
    expect(contrastRatio([9, 9, 9], [9, 9, 9])).toBe(1)
  })

  it('skips see-through colors', () => {
    expect(parseRgb('rgb(1, 2, 3)')).toEqual([1, 2, 3])
    expect(parseRgb('rgba(1, 2, 3, 0.2)')).toBeNull()
  })
})

describe('formatProblems', () => {
  it('says how to fix each problem', () => {
    const report = formatProblems([{ rule: 'covered', content: 'Title', from: 1, to: 2 }])
    expect(report).toContain('1.0s-2.0s  covered: "Title"')
    expect(report).toContain('Draw the text last')
  })
})
