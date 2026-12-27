import { describe, expect, test } from 'bun:test'

import {
  hallEditHref,
  hallForAnniversary,
  hallHref,
  hallOfCeremonyEvent,
  movedHall
} from './links'
import type { Hall } from './types'

const hall = (id: string, more: Partial<Hall> = {}) =>
  ({
    id,
    incenseEnabled: true,
    worshipped: [],
    ceremonies: [],
    ...more
  }) as unknown as Hall
const worships = (personId: string) => [{ personId, name: '', title: '' }]

describe('links of a hall', () => {
  test('the page names the hall and the member visited, when given', () => {
    expect(hallHref()).toBe('/dashboard/hall')
    expect(hallHref('a')).toBe('/dashboard/hall?id=a')
    expect(hallHref(null, 'p')).toBe('/dashboard/hall?gio=p')
    expect(hallHref('a', 'p')).toBe('/dashboard/hall?id=a&gio=p')
  })

  test('the form edits a hall, the first one, or adds one', () => {
    expect(hallEditHref()).toBe('/dashboard/hall/edit')
    expect(hallEditHref('a')).toBe('/dashboard/hall/edit?id=a')
    expect(hallEditHref('new')).toBe('/dashboard/hall/edit?new=1')
  })
})

describe('the hall of a death anniversary', () => {
  test('the hall that worships the member, else the first, with incense on', () => {
    const halls = [
      hall('closed', { incenseEnabled: false, worshipped: worships('p') }),
      hall('first'),
      hall('theirs', { worshipped: worships('p') })
    ]
    expect(hallForAnniversary(halls, 'p')?.id).toBe('theirs')
    expect(hallForAnniversary(halls, 'someone else')?.id).toBe('first')
    expect(hallForAnniversary([halls[0]], 'p')).toBeNull()
    expect(hallForAnniversary([], 'p')).toBeNull()
  })
})

test('a ceremony event belongs to the hall that holds the ceremony', () => {
  const halls = [
    hall('a', { ceremonies: [{ id: 'c1' }] as Hall['ceremonies'] }),
    hall('b', { ceremonies: [{ id: 'c2' }] as Hall['ceremonies'] })
  ]
  expect(hallOfCeremonyEvent(halls, 'hall-c2')?.id).toBe('b')
  expect(hallOfCeremonyEvent(halls, 'hall-gone')).toBeNull()
  expect(hallOfCeremonyEvent(halls, 'c2')).toBeNull()
  expect(hallOfCeremonyEvent(halls, null)).toBeNull()
})

test('moving a hall keeps the others in order', () => {
  expect(movedHall(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
  expect(movedHall(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
  expect(movedHall(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
  expect(movedHall(['a', 'b'], 1, 2)).toEqual(['a', 'b'])
})
