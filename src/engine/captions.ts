import { escapeXml, wrapText } from './svg'
import { estimateWords } from './timeline'
import type { CaptionStyle, TimedLine, Timeline } from './types'

export const CAPTION_CLASS = 'caption'
/** Captions linger briefly so the last word can be read. */
export const CAPTION_HOLD = 0.25
const CAPTION_LEAD = 0.1

const DEFAULT_STYLE: CaptionStyle = {
  background: '#fffaf0',
  spokenColor: '#20203a',
  upcomingColor: '#77748c',
  fontSize: 54,
  bottom: 120,
}

const lineAt = (timeline: Timeline, time: number): TimedLine | undefined =>
  timeline.lines.find(
    (line) => time >= line.start - CAPTION_LEAD && time <= line.end + CAPTION_HOLD,
  )

/** Captions with each word lighting up as it is spoken. */
export function renderCaptions(
  timeline: Timeline,
  time: number,
  size: { width: number; height: number },
  overrides: Partial<CaptionStyle> = {},
): string {
  const line = lineAt(timeline, time)
  if (!line) return ''

  const style = { ...DEFAULT_STYLE, ...overrides }
  const lineHeight = style.fontSize * 1.22
  const averageCharacterWidth = style.fontSize * 0.56
  const maxCharacters = Math.floor((size.width - 260) / averageCharacterWidth)
  const rows = wrapText(line.text, maxCharacters)
  const longestRow = Math.max(...rows.map((row) => row.length))
  const width = Math.min(size.width - 120, longestRow * averageCharacterWidth + 90)
  const height = rows.length * lineHeight + 60
  const top = size.height - style.bottom - height
  const left = (size.width - width) / 2

  const words = line.words ?? estimateWords(line)
  let wordIndex = 0
  const renderRow = (row: string, rowIndex: number) => {
    const spans = row.split(' ').map((word) => {
      const spoken = time >= (words[wordIndex++]?.start ?? line.start)
      return `<tspan fill="${spoken ? style.spokenColor : style.upcomingColor}">${escapeXml(word)}</tspan>`
    })
    const y = top + 22 + lineHeight * (rowIndex + 0.82)
    return `<text x="${size.width / 2}" y="${y}" text-anchor="middle" font-family="display" font-size="${style.fontSize}">${spans.join(' ')}</text>`
  }

  return `<g class="${CAPTION_CLASS}"><rect x="${left}" y="${top}" width="${width}" height="${height}" rx="26" fill="${style.background}"/>${rows.map(renderRow).join('')}</g>`
}
