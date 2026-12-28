import { describe, expect, test } from 'bun:test'

import { cardSpan } from '@/components/home/featureGrid'

/** The rows the cards make in a grid of `columns` tracks, as the tracks each card takes. */
function rows(
  count: number,
  columns: number,
  spanOf: (classes: string) => number
) {
  const result: number[][] = [[]]
  for (let i = 0; i < count; i++) {
    const span = spanOf(cardSpan(i, count))
    const row = result[result.length - 1]
    if (row.reduce((a, b) => a + b, 0) + span > columns) result.push([span])
    else row.push(span)
  }
  return result
}

const narrowSpan = (classes: string) =>
  classes.split(' ').includes('col-span-2') ? 2 : 1
const wideSpan = (classes: string) =>
  Number(/lg:col-span-(\d)/.exec(classes)?.[1])

describe('the feature cards on the home page', () => {
  const counts = [1, 2, 3, 4, 5, 6, 7, 8, 9]

  test.each(counts)('%d cards fill every row on a phone', (count) => {
    for (const row of rows(count, 2, narrowSpan))
      expect(row.reduce((a, b) => a + b, 0)).toBe(2)
  })

  test.each(counts)('%d cards fill every row on a wide screen', (count) => {
    const made = rows(count, 6, wideSpan)
    for (const row of made) expect(row.reduce((a, b) => a + b, 0)).toBe(6)
    if (count > 1) for (const row of made) expect(row.length).toBeGreaterThan(1)
  })
})
