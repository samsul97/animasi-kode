import type { FrameMeasurement } from '../checks/types'

/** What the page exposes to the command line while checking and recording. */
export interface PlayerBridge {
  size: { width: number; height: number }
  duration: number
  sentences: { text: string; start: number; end: number }[]
  showFrame: (time: number) => void
  measureFrame: (time: number) => FrameMeasurement
}

declare global {
  interface Window {
    player?: PlayerBridge
    playerError?: string
  }
}
