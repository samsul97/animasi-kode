import { CAPTION_CLASS } from '../engine/captions'
import { contrastRatio, parseRgb } from './color'
import type { FrameMeasurement, MeasuredText } from './types'

/**
 * Runs in the browser and reports what is wrong with the text in the current frame.
 *
 * Mark intended exceptions in the drawing:
 *   data-check="ignore"       decoration, not meant to be read
 *   data-check="background"   scenery such as a shop sign; may be cropped or covered
 *   data-check="overlap"      deliberately drawn over other text
 */
const SCREEN_MARGIN = 8
const SHAPE_MARGIN = 6
const MIN_OPACITY = 0.15
const MIN_CONTRAST = 2.5
const OVERLAP_SHARE = 0.25
const SAMPLE_POINTS = [0.05, 0.16, 0.27, 0.38, 0.5, 0.62, 0.73, 0.84, 0.95]
/** One bad sample can be a gap between letters. Two mean the text is really affected. */
const MIN_BAD_SAMPLES = 2

interface Candidate {
  element: SVGTextElement
  content: string
  box: DOMRect
  opacity: number
}

const hasMark = (element: Element, ...marks: string[]) =>
  marks.some((mark) => element.closest(`[data-check~="${mark}"]`) !== null)

const fillsScreen = (box: DOMRect) =>
  box.width >= innerWidth * 0.95 && box.height >= innerHeight * 0.95

function effectiveOpacity(element: Element): number {
  let opacity = 1
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = getComputedStyle(node)
    if (style.display === 'none' || style.visibility === 'hidden') return 0
    opacity *= Number(style.opacity)
  }
  return opacity
}

function findTexts(stage: SVGSVGElement): Candidate[] {
  return [...stage.querySelectorAll('text')].flatMap((element) => {
    const content = (element.textContent ?? '').replace(/\s+/g, ' ').trim()
    const box = element.getBoundingClientRect()
    const opacity = effectiveOpacity(element)
    const onScreen =
      box.right > 0 && box.bottom > 0 && box.left < innerWidth && box.top < innerHeight
    const readable = box.width >= 6 && box.height >= 12 && opacity >= MIN_OPACITY
    if (!content || !onScreen || !readable || hasMark(element, 'ignore')) return []
    return [{ element, content, box, opacity }]
  })
}

function samplePoints({ box }: Candidate): { x: number; y: number }[] {
  const y = (box.top + box.bottom) / 2
  return SAMPLE_POINTS.map((share) => ({ x: box.left + box.width * share, y })).filter(
    (point) => point.x >= 0 && point.x <= innerWidth && y >= 0 && y <= innerHeight,
  )
}

const containsPoint = (shape: SVGGeometryElement, point: DOMPoint) =>
  shape.isPointInFill(point) || shape.isPointInStroke(point)

function isVisibleShape(shape: SVGGeometryElement): boolean {
  const style = getComputedStyle(shape)
  const painted = style.fill !== 'none' && Number(style.fillOpacity) >= MIN_OPACITY
  return Number(style.opacity) >= MIN_OPACITY && (painted || style.stroke !== 'none')
}

/** The closest shape drawn behind the text, such as a button or a label. */
function findBackingShape(element: SVGTextElement, center: DOMPoint): SVGGeometryElement | null {
  const textMatrix = element.getCTM()
  const textHeight = element.getBoundingClientRect().height
  for (let node = element.previousElementSibling; node; node = node.previousElementSibling) {
    if (!(node instanceof SVGGeometryElement)) continue
    const matrix = node
      .getCTM()
      ?.inverse()
      .multiply(textMatrix ?? new DOMMatrix())
    if (!matrix || !containsPoint(node, center.matrixTransform(matrix))) continue
    const box = node.getBoundingClientRect()
    if (fillsScreen(box)) return null
    if (box.height >= textHeight * 0.9 && isVisibleShape(node)) return node
  }
  return null
}

function overflowsShape({ element }: Candidate): boolean {
  const box = element.getBBox()
  const centerY = box.y + box.height / 2
  const shape = findBackingShape(element, new DOMPoint(box.x + box.width / 2, centerY))
  const matrix = shape
    ?.getCTM()
    ?.inverse()
    .multiply(element.getCTM() ?? new DOMMatrix())
  if (!shape || !matrix) return false
  const edges = [box.x - SHAPE_MARGIN, box.x + box.width + SHAPE_MARGIN]
  return !edges.every((x) => containsPoint(shape, new DOMPoint(x, centerY).matrixTransform(matrix)))
}

/** True when a solid shape drawn later sits on top of the text at this point. */
function isCoveredAt(element: SVGTextElement, x: number, y: number): boolean {
  for (const hit of document.elementsFromPoint(x, y)) {
    if (hit === element || element.contains(hit) || !(hit instanceof SVGElement)) return false
    if (hit.tagName === 'svg') return false
    const isPartOfSameLabel =
      hit.matches('text, tspan') && hit.closest('g') === element.closest('g')
    const isSeeThrough = effectiveOpacity(hit) < 0.5 || getComputedStyle(hit).fill === 'none'
    if (isPartOfSameLabel || isSeeThrough || fillsScreen(hit.getBoundingClientRect())) continue
    if (hasMark(hit, 'overlap') || hit.closest(`.${CAPTION_CLASS}`)) continue
    return Boolean(element.compareDocumentPosition(hit) & Node.DOCUMENT_POSITION_FOLLOWING)
  }
  return false
}

function isCovered(candidate: Candidate): boolean {
  if (candidate.opacity <= 0.5 || hasMark(candidate.element, 'overlap', 'background')) return false
  const covered = samplePoints(candidate).filter(({ x, y }) => isCoveredAt(candidate.element, x, y))
  return covered.length >= MIN_BAD_SAMPLES
}

/** Color of the letter at this point, or null when the point falls between words. */
function textColorAt(element: SVGTextElement, x: number) {
  const spans = [...element.querySelectorAll('tspan')]
  const span = spans.find((candidate) => {
    const box = candidate.getBoundingClientRect()
    return x >= box.left && x <= box.right
  })
  if (spans.length > 0 && !span) return null
  return parseRgb(getComputedStyle(span ?? element).fill)
}

function backgroundColorAt(element: SVGTextElement, x: number, y: number) {
  const hits = document.elementsFromPoint(x, y)
  const textIndex = hits.findIndex((hit) => hit === element || element.contains(hit))
  if (textIndex < 0) return null
  for (const hit of hits.slice(textIndex + 1)) {
    if (!(hit instanceof SVGGeometryElement) || effectiveOpacity(hit) < 0.5) continue
    const color = parseRgb(getComputedStyle(hit).fill)
    if (color) return color
  }
  return null
}

function hasLowContrast(candidate: Candidate): boolean {
  const { element, opacity } = candidate
  const style = getComputedStyle(element)
  const isOutlined = style.stroke !== 'none' && Number.parseFloat(style.strokeWidth) >= 3
  if (opacity <= 0.5 || isOutlined || hasMark(element, 'background')) return false
  const faint = samplePoints(candidate).filter(({ x, y }) => {
    const foreground = textColorAt(element, x)
    const background = backgroundColorAt(element, x, y)
    return foreground && background && contrastRatio(foreground, background) < MIN_CONTRAST
  })
  return faint.length >= MIN_BAD_SAMPLES
}

function overlapArea(first: DOMRect, second: DOMRect): number {
  const width = Math.min(first.right, second.right) - Math.max(first.left, second.left)
  const height = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top)
  return Math.max(0, width) * Math.max(0, height)
}

function findOverlaps(candidates: Candidate[]): [string, string][] {
  const eligible = candidates.filter(
    ({ element, opacity }) => opacity >= 0.5 && !hasMark(element, 'overlap', 'background'),
  )
  const area = ({ box }: Candidate) => box.width * box.height
  return eligible.flatMap((first, index) =>
    eligible
      .slice(index + 1)
      .filter((second) => first.element.parentNode !== second.element.parentNode)
      .filter(
        (second) =>
          overlapArea(first.box, second.box) > OVERLAP_SHARE * Math.min(area(first), area(second)),
      )
      .map((second): [string, string] => [first.content, second.content]),
  )
}

const isOffScreen = ({ element, box }: Candidate) =>
  !hasMark(element, 'background') &&
  (box.left < SCREEN_MARGIN ||
    box.top < SCREEN_MARGIN ||
    box.right > innerWidth - SCREEN_MARGIN ||
    box.bottom > innerHeight - SCREEN_MARGIN)

export function measureStage(stage: SVGSVGElement): FrameMeasurement {
  const candidates = findTexts(stage)
  const texts = candidates.map((candidate): MeasuredText => {
    const covered = isCovered(candidate)
    return {
      content: candidate.content,
      isCaption: candidate.element.closest(`.${CAPTION_CLASS}`) !== null,
      height: candidate.box.height,
      offScreen: isOffScreen(candidate),
      overflowsShape: overflowsShape(candidate),
      covered,
      lowContrast: !covered && hasLowContrast(candidate),
    }
  })
  return { texts, overlaps: findOverlaps(candidates) }
}
