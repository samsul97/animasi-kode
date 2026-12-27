type Rgb = [number, number, number]

const MIN_ALPHA = 0.6

/** Parses the `rgb()` strings browsers compute. Returns null for see-through colors. */
export function parseRgb(value: string): Rgb | null {
  const match = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(value)
  if (!match) return null
  const [, red, green, blue, alpha = '1'] = match
  return Number(alpha) > MIN_ALPHA ? [Number(red), Number(green), Number(blue)] : null
}

const linearize = (channel: number) => {
  const value = channel / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

const luminance = ([red, green, blue]: Rgb) =>
  0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue)

/** WCAG contrast ratio, from 1 (same color) to 21 (black on white). */
export function contrastRatio(first: Rgb, second: Rgb): number {
  const [darker = 0, lighter = 0] = [luminance(first), luminance(second)].sort((a, b) => a - b)
  return (lighter + 0.05) / (darker + 0.05)
}
