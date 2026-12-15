import { describe, expect, it } from 'vitest'
import { wrapToMiddle } from '../../src/lib/carousel.js'

describe('wrapToMiddle', () => {
  it('keeps offsets that already sit in the middle copy [n, 2n)', () => {
    expect(wrapToMiddle(5, 5)).toBe(5)
    expect(wrapToMiddle(9, 5)).toBe(9)
    expect(wrapToMiddle(3, 3)).toBe(3)
    expect(wrapToMiddle(5, 3)).toBe(5)
  })

  it('recentres offsets beyond a single clone set with modular arithmetic', () => {
    // n = 5: total copies span 0..14, middle copy is 5..9
    expect(wrapToMiddle(10, 5)).toBe(5)
    expect(wrapToMiddle(14, 5)).toBe(9)
    expect(wrapToMiddle(15, 5)).toBe(5)
    expect(wrapToMiddle(100, 5)).toBe(5)
    expect(wrapToMiddle(101, 5)).toBe(6)
    expect(wrapToMiddle(-1, 5)).toBe(9)
    expect(wrapToMiddle(-5, 5)).toBe(5)
    expect(wrapToMiddle(-11, 5)).toBe(9)
    expect(wrapToMiddle(0, 5)).toBe(5)
  })

  it('rounds fractional positions (inertia mid-pixels) to the nearest slide', () => {
    expect(wrapToMiddle(4.6, 5)).toBe(5)
    expect(wrapToMiddle(5.4, 5)).toBe(5)
    expect(wrapToMiddle(9.6, 5)).toBe(5)
    // -0.6 rounds to -1 (the slide before the first visible one) → last slot
    // of the middle copy, 9; -0.4 rounds to 0 → first slot, 5.
    expect(wrapToMiddle(-0.6, 5)).toBe(9)
    expect(wrapToMiddle(-0.4, 5)).toBe(5)
  })

  it('handles a single visible project', () => {
    expect(wrapToMiddle(0, 1)).toBe(1)
    expect(wrapToMiddle(1, 1)).toBe(1)
    expect(wrapToMiddle(7, 1)).toBe(1)
    expect(wrapToMiddle(-3, 1)).toBe(1)
  })

  it('returns 0 for invalid counts instead of NaN', () => {
    expect(wrapToMiddle(5, 0)).toBe(0)
    expect(wrapToMiddle(5, -2)).toBe(0)
    expect(wrapToMiddle(5, Number.NaN)).toBe(0)
    expect(wrapToMiddle(5, undefined)).toBe(0)
  })
})
