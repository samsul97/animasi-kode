import type { Page } from 'playwright'
import { findProblems, type TimedMeasurement } from './find-problems'
import type { Problem } from './types'

const STEP = 0.1

/** Measures ten frames per second of the open video and lists what looks wrong. */
export async function checkVideo(page: Page, duration: number): Promise<Problem[]> {
  const sentences = await page.evaluate(() => window.player?.sentences ?? [])
  const measurements: TimedMeasurement[] = []
  for (let index = 0; index * STEP <= duration; index += 1) {
    const time = Math.round(index * STEP * 1000) / 1000
    const frame = await page.evaluate((value) => window.player?.measureFrame(value), time)
    if (frame) measurements.push({ time, ...frame })
  }
  return findProblems(measurements, { duration, step: STEP, sentences })
}
