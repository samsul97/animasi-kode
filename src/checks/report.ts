import type { Problem, RuleId } from './types'

const ADVICE: Record<RuleId, string> = {
  'off-screen': 'Text leaves the screen. Make it smaller or split it with wrapText().',
  'overflows-shape': 'Text is wider than the shape behind it. Widen the shape.',
  'too-brief': 'Text disappears before it can be read. Show it earlier or remove it.',
  overlapping: 'Two texts are drawn on top of each other. Hide one before showing the next.',
  'caption-cut-off': 'The last word never lights up. Add a pause to this line.',
  covered: 'Something is drawn over this text. Draw the text last.',
  'low-contrast': 'Text is hard to see on its background. Darken it or add an outline.',
}

export function formatProblems(problems: Problem[]): string {
  if (problems.length === 0) return 'No visual problems found.'
  const details = problems.map(
    ({ rule, content, from, to }) =>
      `  ${from.toFixed(1)}s-${to.toFixed(1)}s  ${rule}: "${content.slice(0, 80)}"\n    ${ADVICE[rule]}`,
  )
  return [`${problems.length} visual problem(s) found:`, ...details].join('\n')
}
