import { compareBirth } from '@/core/members/compareBirth'
import { Gender } from '@/core/types'

import { burialPlaceOf, deathLunarDate, mostCommonSurname } from './bookFacts'
import {
  groupOwnChildren,
  membersWithEntry,
  readBookLinks,
  type BookDivorce,
  type ChildGroupKind,
  type ChildLinks
} from './bookFamilies'

/**
 * "Phả ký": the whole tree as a printable book, one entry per family, grouped
 * by generation (Dashboard → Lineage → Family book). Everything here is pure:
 * the page in `app/dashboard/lineage/book` loads the rows and renders what
 * these helpers return.
 */

/** The person columns the book reads; the book page loads whole rows. */
export interface LineageBookPerson {
  id: string
  full_name: string
  gender: Gender
  birth_year: number | null
  birth_month: number | null
  birth_day: number | null
  death_year: number | null
  death_month: number | null
  death_day: number | null
  death_lunar_year: number | null
  death_lunar_month: number | null
  death_lunar_day: number | null
  is_deceased: boolean
  is_in_law: boolean
  birth_order: number | null
  generation: number | null
  other_names: string | null
  note: string | null
  /** Missing on databases not upgraded yet. */
  burial_place?: string | null
}

export interface BookRelationshipRow {
  id: string
  type: string
  person_a: string
  person_b: string
  created_at?: string | null
  /** Missing on databases not upgraded yet. */
  divorced?: boolean
  divorce_year?: number | null
}

export type ParentLabel = 'father' | 'mother' | 'parent'
export type SpouseLabel = 'wife' | 'husband' | 'spouse'

/** A member named in someone's text, pointing to where they are described. */
export interface BookRef {
  person: LineageBookPerson
  /** The number of the entry that describes them. */
  number: string
  /** False for an in-law described inside their spouse's entry. */
  hasEntry: boolean
}

/** Everything the book says about one member; each member has exactly one. */
export interface BookMember {
  person: LineageBookPerson
  parents: Array<BookRef & { label: ParentLabel }>
  deathLunar: {
    day: number
    month: number
    year: number | null
    leap: boolean
  } | null
  /** "An táng tại …": only for a deceased member with a burial place. */
  burialPlace: string | null
}

/** A spouse of someone, and how that marriage ended if it did. */
export interface BookSpouseRef extends BookRef {
  divorce: BookDivorce | null
}

export interface BookSpouse extends BookSpouseRef {
  label: SpouseLabel
  /** Null when they are described in another entry: one line points there. */
  described: (BookMember & { otherSpouses: BookSpouseRef[] }) | null
}

export interface BookChildGroup {
  kind: ChildGroupKind
  /** The parent a `with` or `of` group is named after. */
  parent: BookRef | null
  children: Array<BookRef & { adopted: boolean }>
}

/** A member of the family line with their spouses and children. */
export interface BookEntry extends BookMember {
  /** "generation.position", like 2.1; "?.1" when the generation is unknown. */
  number: string
  spouses: BookSpouse[]
  childGroups: BookChildGroup[]
}

export interface BookGeneration {
  generation: number
  entries: BookEntry[]
}

export interface LineageBook {
  generations: BookGeneration[]
  /** Entries of members without a generation: the section at the end. */
  unknown: BookEntry[]
  /** Most common first name token, or null when there is no clear one. */
  surname: string | null
}

const parentLabel = (gender: Gender): ParentLabel =>
  gender === 'male' ? 'father' : gender === 'female' ? 'mother' : 'parent'

const spouseLabel = (gender: Gender): SpouseLabel =>
  gender === 'female' ? 'wife' : gender === 'male' ? 'husband' : 'spouse'

/** How many members these entries describe, spouses included. */
export function countMembers(entries: BookEntry[]): number {
  return entries.reduce(
    (sum, entry) =>
      sum + 1 + entry.spouses.filter((spouse) => spouse.described).length,
    0
  )
}

/**
 * Builds the book. Every member is described exactly once: in an entry of
 * their own, or, for an in-law, inside the first entry of a spouse, whatever
 * generation the in-law is given. Entries of one generation follow their
 * parents' order in the generations before; those with no parent in the tree
 * come last, by birth. Members without a generation go into `unknown`.
 */
export function buildLineageBook(
  persons: LineageBookPerson[],
  relationships: BookRelationshipRow[]
): LineageBook {
  const links = readBookLinks(persons, relationships)
  const entryIds = membersWithEntry(persons, links)
  const heads = persons.filter((p) => entryIds.has(p.id))

  /** Member → the member whose entry describes them. */
  const home = new Map<string, string>()
  const numbers = new Map<string, string>()
  const position = new Map<string, number>()
  const place = (ordered: LineageBookPerson[], prefix: string) =>
    ordered.forEach((head, i) => {
      numbers.set(head.id, `${prefix}.${i + 1}`)
      const inLaws = links
        .spouses(head.id)
        .filter((s) => !entryIds.has(s.id) && !home.has(s.id))
      for (const { id } of [head, ...inLaws]) {
        home.set(id, head.id)
        position.set(id, i)
      }
    })

  const sections: Array<{ generation: number; heads: LineageBookPerson[] }> = []
  const generationNumbers = [
    ...new Set(heads.flatMap((p) => p.generation ?? []))
  ].sort((a, b) => a - b)
  for (const generation of generationNumbers) {
    const ordered = heads
      .filter((p) => p.generation === generation)
      .map((person) => ({
        person,
        parentOrder: Math.min(
          Number.MAX_SAFE_INTEGER,
          ...links
            .parents(person.id)
            .flatMap((p) => position.get(p.person.id) ?? [])
        )
      }))
      .sort(
        (a, b) =>
          a.parentOrder - b.parentOrder || compareBirth(a.person, b.person)
      )
      .map((x) => x.person)
    place(ordered, `${generation}`)
    sections.push({ generation, heads: ordered })
  }
  const unknown = heads.filter((p) => p.generation == null).sort(compareBirth)
  place(unknown, '?')

  const refTo = (person: LineageBookPerson): BookRef => ({
    person,
    number: numbers.get(home.get(person.id) ?? person.id) ?? '',
    hasEntry: entryIds.has(person.id)
  })
  const describe = (person: LineageBookPerson): BookMember => ({
    person,
    parents: links.parents(person.id).map(({ person: p }) => ({
      ...refTo(p),
      label: parentLabel(p.gender)
    })),
    deathLunar: deathLunarDate(person),
    burialPlace: burialPlaceOf(person)
  })
  const childGroup = ({
    kind,
    parent,
    children
  }: ChildLinks): BookChildGroup => ({
    kind,
    parent: parent && refTo(parent),
    children: children.map(({ person, adopted }) => ({
      ...refTo(person),
      adopted
    }))
  })

  // Children already listed under a parent with an entry; the others are
  // listed where their in-law parent is described.
  const listed = new Set(
    heads.flatMap((p) => links.children(p.id).map((c) => c.person.id))
  )
  const entryFor = (person: LineageBookPerson): BookEntry => {
    const spouses = links.spouses(person.id).map((s): BookSpouse => ({
      ...refTo(s),
      label: spouseLabel(s.gender),
      divorce: links.divorce(person.id, s.id),
      described:
        home.get(s.id) === person.id
          ? {
              ...describe(s),
              otherSpouses: links
                .spouses(s.id)
                .filter((other) => other.id !== person.id)
                .map((other) => ({
                  ...refTo(other),
                  divorce: links.divorce(s.id, other.id)
                }))
            }
          : null
    }))
    const groups = groupOwnChildren(person.id, links)
    for (const spouse of spouses) {
      if (!spouse.described) continue
      const children = links
        .children(spouse.person.id)
        .filter((c) => !listed.has(c.person.id))
      children.forEach((c) => listed.add(c.person.id))
      if (children.length > 0)
        groups.push({ kind: 'of', parent: spouse.person, children })
    }
    return {
      ...describe(person),
      number: numbers.get(person.id) ?? '',
      spouses,
      childGroups: groups.map(childGroup)
    }
  }

  return {
    generations: sections.map((s) => ({
      generation: s.generation,
      entries: s.heads.map(entryFor)
    })),
    unknown: unknown.map(entryFor),
    surname: mostCommonSurname(persons)
  }
}
