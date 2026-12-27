export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

export const lerp = (from: number, to: number, progress: number) => from + (to - from) * progress

/** Eases both ends, so movement neither starts nor stops abruptly. */
export const smoothstep = (value: number) => {
  const x = clamp(value)
  return x * x * (3 - 2 * x)
}

/** Goes from 0 to 1, starting at `start` and taking `duration` seconds. */
export const fadeIn = (time: number, start: number, duration = 0.3) =>
  smoothstep((time - start) / duration)

/** 1 between `start` and `end`, with a soft fade at both sides. */
export const visibleBetween = (time: number, start: number, end: number, fade = 0.3) =>
  fadeIn(time, start, fade) * (1 - fadeIn(time, end - fade, fade))

const OVERSHOOT = 1.7

/** Scale for something popping in: 0, slightly past 1, then 1. */
export const pop = (time: number, start: number, duration = 0.4) => {
  const x = (time - start) / duration
  if (x <= 0) return 0
  if (x >= 1) return 1
  return 1 + (OVERSHOOT + 1) * (x - 1) ** 3 + OVERSHOOT * (x - 1) ** 2
}

/** Gentle idle movement. Give each object its own `phase` so they do not move in sync. */
export const sway = (time: number, amount = 6, speed = 2, phase = 0) =>
  Math.sin(time * speed + phase) * amount
