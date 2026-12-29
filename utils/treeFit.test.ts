import { describe, expect, test } from 'bun:test'

import {
  centrePoint,
  DEFAULT_COLLAPSE_LEVEL,
  fewerGenerations,
  fitScale,
  fitsReadably,
  LOWEST_FIT_SCALE,
  pointOnResizedTree,
  scrollForCentre,
  type ViewAxis
} from './treeFit'

describe('keeping the place when the view changes size', () => {
  const tree = 3000
  const axis = (view: number, scale: number, centred = true): ViewAxis => ({
    view,
    content: tree * scale,
    centred
  })

  test('the same point is in the middle of a larger and a smaller view', () => {
    for (const scale of [0.7, 1, 1.6]) {
      const point = centrePoint(900, axis(400, scale), scale)
      for (const view of [300, 400, 844, 1280]) {
        const scroll = scrollForCentre(point, axis(view, scale), scale)
        expect(centrePoint(scroll, axis(view, scale), scale)).toBeCloseTo(point)
      }
    }
  })

  test('panned only, never zoomed: the place is kept, not the start', () => {
    const point = centrePoint(1200, axis(390, 1), 1)
    expect(point).toBe(1395)
    expect(scrollForCentre(point, axis(844, 1), 1)).toBe(973)
  })

  test('near an edge the view stops at the edge', () => {
    const start = centrePoint(0, axis(400, 1), 1)
    expect(scrollForCentre(start, axis(1000, 1), 1)).toBe(0)
    const end = centrePoint(tree - 400, axis(400, 1), 1)
    expect(scrollForCentre(end, axis(1000, 1), 1)).toBe(tree - 1000)
  })

  test('a tree smaller than the view is not scrolled, and coming back finds the place', () => {
    const scale = 0.7
    const point = centrePoint(800, axis(390, scale), scale)
    expect(scrollForCentre(point, axis(2560, scale), scale)).toBe(0)
    expect(scrollForCentre(point, axis(390, scale), scale)).toBeCloseTo(800)
  })

  test('a turned phone widens the cards: the same share of the tree stays in the middle', () => {
    const upright: ViewAxis = { view: 390, content: 3000, centred: true }
    const turned: ViewAxis = { view: 844, content: 4200, centred: true }
    const point = centrePoint(450, upright, 1)
    const moved = pointOnResizedTree(point, upright.content, turned.content)
    const scroll = scrollForCentre(moved, turned, 1)
    expect(centrePoint(scroll, turned, 1) / turned.content).toBeCloseTo(
      point / upright.content
    )
    // Without following the tree the view would show people further left.
    expect(scroll).toBeGreaterThan(scrollForCentre(point, turned, 1))
    // And back again
    const back = pointOnResizedTree(moved, turned.content, upright.content)
    expect(scrollForCentre(back, upright, 1)).toBeCloseTo(450)
  })

  test('a tree of the same or an unknown size leaves the point alone', () => {
    expect(pointOnResizedTree(700, 3000, 3000)).toBe(700)
    expect(pointOnResizedTree(700, 0, 3000)).toBe(700)
    expect(pointOnResizedTree(700, 3000, 0)).toBe(700)
  })

  test('a tree in the middle of a wider view counts from its own left edge', () => {
    const narrow: ViewAxis = { view: 1000, content: 600, centred: true }
    expect(centrePoint(0, narrow, 1)).toBe(300)
    expect(centrePoint(0, { ...narrow, centred: false }, 1)).toBe(500)
  })
})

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
