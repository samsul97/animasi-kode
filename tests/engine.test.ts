import { describe, expect, it } from 'vitest'
import { createVideo, defineVideo, text, wrapText } from '../src/engine'
import { pop, visibleBetween } from '../src/engine/easing'
import { mouthShapeFor } from '../src/engine/lip-sync'

describe('easing', () => {
  it('pops from nothing, past full size, and settles', () => {
    expect(pop(0, 1)).toBe(0)
    expect(pop(1.3, 1)).toBeGreaterThan(1)
    expect(pop(2, 1)).toBe(1)
  })

  it('is only visible inside its range', () => {
    expect(visibleBetween(0, 1, 3)).toBe(0)
    expect(visibleBetween(2, 1, 3)).toBe(1)
    expect(visibleBetween(3, 1, 3)).toBe(0)
  })
})

describe('lip sync', () => {
  it.each(['m', 'B', 'p'])('closes the lips on %s', (letter) => {
    expect(mouthShapeFor(letter)).toBe('closed')
  })

  it('rests between words', () => {
    expect(mouthShapeFor(' ')).toBe('rest')
    expect(mouthShapeFor('?')).toBe('rest')
  })
})

describe('svg text', () => {
  it('escapes markup', () => {
    expect(text('a < b & c', { x: 0, y: 0 })).toContain('a &lt; b &amp; c')
  })

  it('wraps without breaking words', () => {
    expect(wrapText('one two three four', 9)).toEqual(['one two', 'three', 'four'])
    expect(wrapText('extraordinarily long', 5)).toEqual(['extraordinarily', 'long'])
  })
})

describe('createVideo', () => {
  const definition = defineVideo({
    title: 'Test',
    script: [
      { scene: 'first', text: 'Hello there.' },
      { scene: 'second', text: 'Goodbye now.' },
    ],
    scenes: {
      first: ({ time }) => `<circle r="${time}"/>`,
      second: () => '<rect/>',
    },
  })

  it('draws the scene that is on at that moment', () => {
    const { timeline, renderFrame } = createVideo(definition)
    expect(renderFrame(0)).toContain('<circle')
    expect(renderFrame(timeline.duration)).toContain('<rect/>')
  })

  it('always gives the same picture for the same time', () => {
    const { renderFrame } = createVideo(definition)
    const before = renderFrame(1)
    renderFrame(3)
    expect(renderFrame(1)).toBe(before)
  })

  it('names a scene that was never drawn', () => {
    expect(() => createVideo({ ...definition, scenes: {} })).toThrow('scene "first"')
  })
})
