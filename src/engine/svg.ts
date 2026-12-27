import { clamp } from './easing'

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }

export const escapeXml = (value: string | number) =>
  String(value).replace(/[&<>"]/g, (character) => ESCAPES[character] ?? character)

export interface TextOptions {
  x: number
  y: number
  size?: number
  color?: string
  font?: 'display' | 'body'
  align?: 'start' | 'middle' | 'end'
  /** Color of a thick outline, for text over busy pictures. */
  outline?: string
}

export function text(content: string | number, options: TextOptions): string {
  const {
    x,
    y,
    size = 80,
    color = '#20203a',
    font = 'display',
    align = 'middle',
    outline,
  } = options
  const stroke = outline
    ? ` stroke="${outline}" stroke-width="${size * 0.16}" stroke-linejoin="round" paint-order="stroke"`
    : ''
  return `<text x="${x}" y="${y}" text-anchor="${align}" font-family="${font}" font-size="${size}" fill="${color}"${stroke}>${escapeXml(content)}</text>`
}

export interface GroupOptions {
  x?: number
  y?: number
  scale?: number
  rotate?: number
  opacity?: number
}

/** Moves, scales, rotates or fades a drawing. Draw it around 0,0 first. */
export function group(content: string, options: GroupOptions = {}): string {
  const { x = 0, y = 0, scale = 1, rotate = 0, opacity = 1 } = options
  if (opacity <= 0 || scale === 0) return ''
  return `<g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})" opacity="${clamp(opacity)}">${content}</g>`
}

/** Breaks a sentence into lines of at most `maxCharacters`. */
export function wrapText(content: string, maxCharacters = 26): string[] {
  const lines: string[] = []
  for (const word of content.split(' ')) {
    const current = lines.at(-1)
    if (current !== undefined && `${current} ${word}`.length <= maxCharacters) {
      lines[lines.length - 1] = `${current} ${word}`
    } else {
      lines.push(word)
    }
  }
  return lines
}
