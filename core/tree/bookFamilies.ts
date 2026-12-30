import { compareBirth } from '@/core/members/compareBirth'
import type { Gender } from '@/core/types'

import type { BookRelationshipRow, LineageBookPerson } from './lineageBook'
import { compareSpouses } from './treeHelpers'

/**
 * Who belongs with whom in the family book: which members have an entry of
 * their own, and how the children of an entry are grouped.
 */

export interface BookLink {
  person: LineageBookPerson
  adopted: boolean
}

export interface BookLinks {
  /** Fathers first, then mothers. */
  parents: (id: string) => BookLink[]
  /** In birth order. */
  children: (id: string) => BookLink[]
  /** In the same order as the tree. */
  spouses: (id: string) => LineageBookPerson[]
  /** How the marriage of two spouses ended; null while it lasts. */
  divorce: (id: string, spouseId: string) => BookDivorce | null
}

export interface BookDivorce {
  year: number | null
}

const genderRank = (gender: Gender) =>
  gender === 'male' ? 0 : gender === 'female' ? 1 : 2

/** The relationship rows as sorted lists per member; unknown ids are skipped. */
export function readBookLinks(
  persons: LineageBookPerson[],
  relationships: BookRelationshipRow[]
): BookLinks {
  const byId = new Map(persons.map((p) => [p.id, p]))
  const parents = new Map<string, BookLink[]>()
  const children = new Map<string, BookLink[]>()
  const spouses = new Map<
    string,
    {
      person: LineageBookPerson
      createdAt: string
      relId: string
      divorce: BookDivorce | null
    }[]
  >()
  const add = <T extends { person: LineageBookPerson }>(
    lists: Map<string, T[]>,
    id: string,
    item: T
  ) => {
    const list = lists.get(id) ?? []
    if (!list.some((x) => x.person.id === item.person.id)) list.push(item)
    lists.set(id, list)
  }
  for (const r of relationships) {
    const a = byId.get(r.person_a)
    const b = byId.get(r.person_b)
    if (!a || !b || a === b) continue
    if (r.type === 'biological_child' || r.type === 'adopted_child') {
      const adopted = r.type === 'adopted_child'
      add(parents, b.id, { person: a, adopted })
      add(children, a.id, { person: b, adopted })
    } else if (r.type === 'marriage') {
      const link = {
        createdAt: r.created_at ?? '',
        relId: r.id,
        divorce: r.divorced ? { year: r.divorce_year ?? null } : null
      }
      add(spouses, a.id, { person: b, ...link })
      add(spouses, b.id, { person: a, ...link })
    }
  }
  for (const list of parents.values())
    list.sort(
      (a, b) =>
        genderRank(a.person.gender) - genderRank(b.person.gender) ||
        a.person.id.localeCompare(b.person.id)
    )
  for (const list of children.values())
    list.sort((a, b) => compareBirth(a.person, b.person))
  for (const list of spouses.values()) list.sort(compareSpouses)
  return {
    parents: (id) => parents.get(id) ?? [],
    children: (id) => children.get(id) ?? [],
    spouses: (id) => (spouses.get(id) ?? []).map((s) => s.person),
    divorce: (id, spouseId) =>
      spouses.get(id)?.find((s) => s.person.id === spouseId)?.divorce ?? null
  }
}

/**
 * The members with an entry of their own: everyone of the family line, and the
 * in-laws who are not married to one of them. Of two such in-laws married to
 * each other, the first has the entry. So a member left out always has at
 * least one spouse with an entry, where they are described.
 */
export function membersWithEntry(
  persons: LineageBookPerson[],
  links: BookLinks
): Set<string> {
  const ids = new Set(persons.filter((p) => !p.is_in_law).map((p) => p.id))
  const generationOf = (p: LineageBookPerson) =>
    p.generation ?? Number.MAX_SAFE_INTEGER
  const unattached = persons
    .filter((p) => !ids.has(p.id))
    .filter((p) => !links.spouses(p.id).some((s) => ids.has(s.id)))
    .sort((a, b) => generationOf(a) - generationOf(b) || compareBirth(a, b))
  for (const p of unattached)
    if (!links.spouses(p.id).some((s) => ids.has(s.id))) ids.add(p.id)
  return ids
}

/**
 * - `all`: the children, with nothing to tell apart
 * - `with`: the member's children with `parent`
 * - `of`: children of the spouse `parent`, not recorded as the member's own
 * - `other`: the member's children whose other parent is not recorded
 */
export type ChildGroupKind = 'all' | 'with' | 'of' | 'other'

export interface ChildLinks {
  kind: ChildGroupKind
  parent: LineageBookPerson | null
  children: BookLink[]
}

/** The other parent of a member's child; a spouse of the member comes first. */
function otherParent(
  personId: string,
  child: BookLink,
  spouses: LineageBookPerson[],
  links: BookLinks
): LineageBookPerson | null {
  const others = links
    .parents(child.person.id)
    .filter((p) => p.person.id !== personId)
  // The birth parents of a child this member adopted are not "the other parent".
  const same = others.filter((p) => p.adopted === child.adopted)
  const isSpouse = (p: BookLink) => spouses.some((s) => s.id === p.person.id)
  return (
    (same.find(isSpouse) ?? same[0] ?? others.find(isSpouse))?.person ?? null
  )
}

/**
 * A member's own children, once each. With several spouses they are grouped by
 * the other parent, in the order of the spouses; with one spouse or none, only
 * the children known to be someone else's stand apart.
 */
export function groupOwnChildren(
  personId: string,
  links: BookLinks
): ChildLinks[] {
  const spouses = links.spouses(personId)
  const rest: BookLink[] = []
  const byParent = new Map<string, ChildLinks>(
    spouses.map((s) => [s.id, { kind: 'with', parent: s, children: [] }])
  )
  for (const child of links.children(personId)) {
    const parent = otherParent(personId, child, spouses, links)
    if (!parent || (spouses.length === 1 && parent.id === spouses[0].id)) {
      rest.push(child)
      continue
    }
    const group = byParent.get(parent.id) ?? {
      kind: 'with',
      parent,
      children: []
    }
    group.children.push(child)
    byParent.set(parent.id, group)
  }
  const plain: ChildLinks =
    spouses.length > 1
      ? { kind: 'other', parent: null, children: rest }
      : { kind: 'all', parent: null, children: rest }
  const groups = [...byParent.values()]
  return (
    plain.kind === 'all' ? [plain, ...groups] : [...groups, plain]
  ).filter((g) => g.children.length > 0)
}
