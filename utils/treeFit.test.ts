import { describe, expect, test } from 'bun:test'

import {
  DEFAULT_COLLAPSE_LEVEL,
  fewerGenerations,
  fitScale,
  fitsReadably,
  LOWEST_FIT_SCALE
} from './treeFit'

describe('fitScale', () => {
  test('a wide tree shrinks to the width, never past the edge', () => {
    for (const width of [1001, 1100, 1234, 1400]) {
      const scale = fitScale(1000, width)
      expect(width * scale).toBeLessThanOrEqual(1000)
      expect(width * scale).toBeGreaterThan(1000 - width * 0.011)
    }
  })

  test('a small tree is not enlarged, a huge one stays readable', () => {
    expect(fitScale(1000, 300)).toBe(1)
    expect(fitScale(1000, 90_000)).toBe(LOWEST_FIT_SCALE)
  })

  test('sizes not known yet leave the scale alone', () => {
    expect(fitScale(0, 500)).toBe(1)
    expect(fitScale(500, 0)).toBe(1)
  })
})

test('fitsReadably agrees with the lowest scale', () => {
  expect(fitsReadably(1000 * LOWEST_FIT_SCALE, 1000)).toBe(true)
  expect(fitsReadably(1000 * LOWEST_FIT_SCALE - 1, 1000)).toBe(false)
})

test('fewerGenerations goes down and ends', () => {
  const seen: number[] = []
  let level: number | null = DEFAULT_COLLAPSE_LEVEL
  while ((level = fewerGenerations(level)) !== null) seen.push(level)
  expect(seen.length).toBeGreaterThan(0)
  expect(seen).toEqual([...seen].sort((a, b) => b - a))
  expect(seen.at(-1)).toBeGreaterThan(0)
})
