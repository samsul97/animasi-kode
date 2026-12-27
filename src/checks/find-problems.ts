import type { FrameMeasurement, Problem, RuleId } from './types'

export interface Sentence {
  text: string
  start: number
  end: number
}

export interface TimedMeasurement extends FrameMeasurement {
  time: number
}

interface Options {
  duration: number
  /** Seconds between measurements. */
  step: number
  sentences: Sentence[]
}

const MIN_READING_TIME = 0.6
const MIN_LAST_WORD_TIME = 0.3
const MIN_TEXT_HEIGHT = 16
/** How long a problem must last before it counts. Shorter ones are just animation. */
const TOLERANCE: Partial<Record<RuleId, number>> = {
  'off-screen': 0.3,
  overlapping: 0.3,
  covered: 0.3,
  'low-contrast': 0.3,
}

/** Merges consecutive sightings of the same thing into ranges. */
class Sightings {
  private readonly ranges = new Map<string, { from: number; to: number }[]>()

  constructor(private readonly step: number) {}

  add(key: string, time: number) {
    const ranges = this.ranges.get(key) ?? []
    const last = ranges.at(-1)
    if (last && time - last.to <= this.step * 1.5) last.to = time
    else ranges.push({ from: time, to: time })
    this.ranges.set(key, ranges)
  }

  *entries() {
    for (const [key, ranges] of this.ranges) for (const range of ranges) yield { key, ...range }
  }
}

/** Running numbers such as a score count as one text, not as many brief ones. */
const withoutNumbers = (content: string) => content.replace(/\d+([.,]\d+)?/g, '#')

const letters = (content: string) => content.replace(/[^\p{L}\p{N}]/gu, '')

const lastWord = (sentence: string) =>
  letters(sentence.trim().split(/\s+/).at(-1) ?? '').toLowerCase()

function findCutOffCaptions(measurements: TimedMeasurement[], { sentences, step }: Options) {
  return sentences.flatMap((sentence): Problem[] => {
    const word = lastWord(sentence.text)
    const visibleFrames = measurements.filter(
      ({ time, texts }) =>
        time >= sentence.start &&
        time < sentence.end &&
        texts.some(
          ({ isCaption, content }) => isCaption && letters(content).toLowerCase().endsWith(word),
        ),
    )
    if (visibleFrames.length * step >= MIN_LAST_WORD_TIME) return []
    return [
      { rule: 'caption-cut-off', content: sentence.text, from: sentence.end, to: sentence.end },
    ]
  })
}

function findBriefTexts(measurements: TimedMeasurement[], { duration, step }: Options): Problem[] {
  const appearances = new Sightings(step)
  for (const { time, texts } of measurements) {
    for (const { content, height } of texts) {
      if (height >= MIN_TEXT_HEIGHT) appearances.add(withoutNumbers(content), time)
    }
  }
  return [...appearances.entries()]
    .filter(({ key, from, to }) => {
      const touchesVideoEdge = from <= step || to >= duration - step
      return to - from + step < MIN_READING_TIME && !touchesVideoEdge && letters(key).length > 2
    })
    .map(({ key, from, to }) => ({ rule: 'too-brief', content: key, from, to }))
}

/** Turns per-frame measurements into problems a person can act on. */
export function findProblems(measurements: TimedMeasurement[], options: Options): Problem[] {
  const sightings = new Sightings(options.step)
  const record = (rule: RuleId, content: string, time: number) =>
    sightings.add(JSON.stringify([rule, content]), time)

  for (const { time, texts, overlaps } of measurements) {
    for (const { content, offScreen, overflowsShape, covered, lowContrast } of texts) {
      if (offScreen) record('off-screen', content, time)
      if (overflowsShape) record('overflows-shape', content, time)
      if (covered) record('covered', content, time)
      if (lowContrast) record('low-contrast', content, time)
    }
    for (const pair of overlaps) record('overlapping', pair.join(' / '), time)
  }

  const lasting = [...sightings.entries()].flatMap(({ key, from, to }): Problem[] => {
    const [rule, content] = JSON.parse(key) as [RuleId, string]
    return to - from + options.step >= (TOLERANCE[rule] ?? 0) ? [{ rule, content, from, to }] : []
  })
  return [
    ...lasting,
    ...findBriefTexts(measurements, options),
    ...findCutOffCaptions(measurements, options),
  ].sort((a, b) => a.from - b.from)
}
