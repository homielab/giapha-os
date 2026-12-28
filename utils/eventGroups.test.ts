import { describe, expect, test } from 'bun:test'

import { groupEventsByMonth, monthHeading } from '@/utils/eventGroups'

const on = (year: number, month: number, day: number) => ({
  nextOccurrence: new Date(year, month - 1, day)
})

describe('groupEventsByMonth', () => {
  test('events of one month share a group, in the order given', () => {
    const list = [on(2027, 1, 3), on(2027, 1, 20), on(2027, 2, 1)]
    const groups = groupEventsByMonth(list)
    expect(groups.map((g) => [g.year, g.month, g.events.length])).toEqual([
      [2027, 1, 2],
      [2027, 2, 1]
    ])
    expect(groups[0].events).toEqual([list[0], list[1]])
  })

  test('a list of past events keeps the latest first', () => {
    const groups = groupEventsByMonth([
      on(2026, 12, 20),
      on(2026, 12, 2),
      on(2026, 11, 30)
    ])
    expect(groups.map((g) => g.month)).toEqual([12, 11])
    expect(groups[0].events.map((e) => e.nextOccurrence.getDate())).toEqual([
      20, 2
    ])
  })

  test('the same month of another year is a group of its own', () => {
    const groups = groupEventsByMonth([on(2026, 12, 30), on(2027, 12, 1)])
    expect(groups.map((g) => g.key)).toEqual(['2026-12', '2027-12'])
  })

  test('no events, no groups', () => {
    expect(groupEventsByMonth([])).toEqual([])
  })
})

describe('monthHeading', () => {
  test('names the month and the year in the reader’s language', () => {
    expect(monthHeading(2027, 1, 'en')).toBe('January 2027')
    const vi = monthHeading(2027, 1, 'vi')
    expect(vi).toContain('2027')
    expect(vi.charAt(0)).toBe(vi.charAt(0).toUpperCase())
    expect(vi).not.toBe(monthHeading(2027, 2, 'vi'))
  })
})
