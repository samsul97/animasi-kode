export type RuleId =
  | 'off-screen'
  | 'overflows-shape'
  | 'too-brief'
  | 'overlapping'
  | 'caption-cut-off'
  | 'covered'
  | 'low-contrast'

export interface MeasuredText {
  content: string
  isCaption: boolean
  height: number
  offScreen: boolean
  overflowsShape: boolean
  covered: boolean
  lowContrast: boolean
}

export interface FrameMeasurement {
  texts: MeasuredText[]
  /** Pairs of texts drawn on top of each other. */
  overlaps: [string, string][]
}

export interface Problem {
  rule: RuleId
  content: string
  from: number
  to: number
}
