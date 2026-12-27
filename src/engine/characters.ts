import { sway } from './easing'
import { mouthShapeAt, type MouthShape } from './lip-sync'
import { group } from './svg'
import type { Timeline } from './types'

const OPEN_MOUTHS: Record<Exclude<MouthShape, 'rest'>, { width: number; height: number }> = {
  closed: { width: 44, height: 5 },
  small: { width: 44, height: 16 },
  wide: { width: 62, height: 22 },
  round: { width: 38, height: 34 },
  open: { width: 56, height: 46 },
}

const SMILE =
  '<path d="M-38 38 Q0 78 38 38" fill="none" stroke="#5b1f2b" stroke-width="11" stroke-linecap="round"/>'

const mouth = (shape: MouthShape) => {
  if (shape === 'rest') return SMILE
  const { width, height } = OPEN_MOUTHS[shape]
  return `<ellipse cy="52" rx="${width / 2}" ry="${height / 2}" fill="#5b1f2b"/>`
}

const eye = (x: number, lookAt: number, blinking: boolean) => `
  <g transform="translate(${x} -50) scale(1 ${blinking ? 0.1 : 1})">
    <circle r="38" fill="#fff"/>
    <circle cx="${lookAt * 12}" cy="4" r="19" fill="#20203a"/>
  </g>`

const arm = (side: -1 | 1, wave: number, color: string) =>
  `<path d="M${side * 165} 60 Q${side * 235} ${70 + wave} ${side * 225} ${10 + wave * 2}" fill="none" stroke="${color}" stroke-width="44" stroke-linecap="round"/>`

export interface BlobOptions {
  time: number
  timeline: Timeline
  x: number
  y: number
  color?: string
  speaker?: string
  scale?: number
  /** -1 looks left, 1 looks right. */
  lookAt?: number
  /** Offsets blinking and breathing when several blobs share a scene. */
  phase?: number
}

/** A simple round character whose mouth follows the voice. A starting point for your own. */
export function blob(options: BlobOptions): string {
  const {
    time,
    timeline,
    x,
    y,
    speaker,
    color = '#ff8a5c',
    scale = 1,
    lookAt = 0,
    phase = 0,
  } = options
  const shape = mouthShapeAt(timeline, time, speaker)
  const blinking = (time + phase) % 3.4 < 0.12
  const breath = sway(time, 0.015, 3, phase)
  const wave = sway(time, shape === 'rest' ? 4 : 16, 5, phase)

  return group(
    `<ellipse cy="205" rx="150" ry="24" opacity="0.12"/>
     <g transform="translate(0 200) scale(${1 - breath} ${1 + breath}) translate(0 -200)">
       ${arm(-1, wave, color)}${arm(1, wave, color)}
       <path d="M0 -190 C130 -190 190 -90 185 30 C180 150 100 200 0 200 C-100 200 -180 150 -185 30 C-190 -90 -130 -190 0 -190 Z" fill="${color}"/>
       ${eye(-62, lookAt, blinking)}${eye(62, lookAt, blinking)}
       <circle cx="-112" cy="26" r="24" fill="#fff" opacity="0.28"/>
       <circle cx="112" cy="26" r="24" fill="#fff" opacity="0.28"/>
       ${mouth(shape)}
     </g>`,
    { x, y: y + sway(time, 5, 2.2, phase), scale },
  )
}
