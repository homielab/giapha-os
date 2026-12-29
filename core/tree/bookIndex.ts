import { compareByGivenName } from '@/core/members/givenName'

import type { LineageBook } from './lineageBook'

/** One line of the index: a member and the entry that describes them. */
export interface BookIndexItem {
  id: string
  name: string
  /** The entry's number, like 2.1: the same on every paper size and browser. */
  number: string
}

/**
 * The index at the end of the book: every member once, spouses described
 * inside an entry included, by given name in Vietnamese order. People with
 * the same name follow the order of the book.
 */
export function buildBookIndex(book: LineageBook): BookIndexItem[] {
  const entries = [
    ...book.generations.flatMap((g) => g.entries),
    ...book.unknown
  ]
  const items = entries.flatMap((entry) => [
    { id: entry.person.id, name: entry.person.full_name, number: entry.number },
    ...entry.spouses
      .filter((spouse) => spouse.described)
      .map((spouse) => ({
        id: spouse.person.id,
        name: spouse.person.full_name,
        number: entry.number
      }))
  ])
  // The sort is stable: equal names stay in the order of the book.
  return items.sort((a, b) => compareByGivenName(a.name, b.name))
}
