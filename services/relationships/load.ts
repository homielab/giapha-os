import type {
  EnrichedRelationship,
  RelationshipStats
} from '@/components/relationship/relationshipTypes'
import type { FileStore, Queries } from '@/connectors'
import type { SignedAvatarUrls } from '@/core/members/avatar'
import type { Person } from '@/core/types'
import type { TranslationKey, TranslationValues } from '@/lib/i18n/messages'
import { signAvatarUrls } from '@/services/members/avatars'

type Translate = (key: TranslationKey, values?: TranslationValues) => string

/**
 * Every relationship of one member, each with the member at its other end (the list
 * columns only), the children-in-law derived from the children's marriages, and the
 * descendant counts shown on the member page.
 */
export async function loadRelationshipData(
  queries: Queries,
  personId: string,
  t: Translate
): Promise<{
  relationships: EnrichedRelationship[]
  stats: RelationshipStats
}> {
  const links = await queries.linksOfPerson(personId)

  const relationships: EnrichedRelationship[] = links.map((link) => ({
    id: link.id,
    type: link.type,
    // `a` is the parent of a parent–child link.
    direction:
      link.type === 'marriage'
        ? 'spouse'
        : link.side === 'a'
          ? 'child'
          : 'parent',
    targetPerson: link.person as Person,
    note: link.note,
    createdAt: link.created_at,
    divorced: link.divorced === true,
    divorceYear: link.divorce_year ?? null
  }))

  const children = relationships.filter((r) => r.direction === 'child')
  const childrenIds = children.map((r) => r.targetPerson.id)
  const childIdsOf = (gender: string) =>
    children
      .filter((r) => r.targetPerson.gender === gender)
      .map((r) => r.targetPerson.id)

  // The children's marriages (in-laws) and the grandchildren counts only need
  // the children's ids, so they are asked together.
  const [childrenMarriages, paternalGrandchildren, maternalGrandchildren] =
    await Promise.all([
      queries.marriagesOf(childrenIds),
      queries.countChildLinks(childIdsOf('male')),
      queries.countChildLinks(childIdsOf('female'))
    ])

  const childIdSet = new Set(childrenIds)
  for (const m of childrenMarriages) {
    const isAChild = childIdSet.has(m.person_a)
    const childPerson = isAChild ? m.spouse_a : m.spouse_b
    const spousePerson = isAChild ? m.spouse_b : m.spouse_a
    if (!spousePerson || !childPerson) continue

    const name = childPerson.full_name
    let noteLabel = t('spouseOf', { name })
    if (spousePerson.gender === 'female') {
      noteLabel = t('daughterInLawOf', { name })
    }
    if (spousePerson.gender === 'male') noteLabel = t('sonInLawOf', { name })
    // Append existing marriage note if any
    if (m.note) noteLabel += ` - ${m.note}`

    relationships.push({
      id: m.id + '_inlaw',
      type: 'marriage',
      direction: 'child_in_law',
      targetPerson: spousePerson as Person,
      note: noteLabel,
      divorced: m.divorced === true,
      divorceYear: m.divorce_year ?? null
    })
  }

  return {
    relationships,
    stats: computeRelationshipStats(
      relationships,
      paternalGrandchildren,
      maternalGrandchildren
    )
  }
}

function computeRelationshipStats(
  relationships: EnrichedRelationship[],
  paternalGrandchildren: number,
  maternalGrandchildren: number
): RelationshipStats {
  const biological = relationships.filter(
    (r) => r.direction === 'child' && r.type === 'biological_child'
  )
  const inLaws = relationships.filter((r) => r.direction === 'child_in_law')
  const count = (list: EnrichedRelationship[], gender: string) =>
    list.filter((r) => r.targetPerson.gender === gender).length

  return {
    biologicalChildren: biological.length,
    maleBiologicalChildren: count(biological, 'male'),
    femaleBiologicalChildren: count(biological, 'female'),
    paternalGrandchildren,
    maternalGrandchildren,
    sonInLaw: count(inLaws, 'male'),
    daughterInLaw: count(inLaws, 'female')
  }
}

/**
 * The avatar addresses of every relative, asked for at once. Never throws: when it fails
 * the list still shows and the photos fall back to `/api/avatar`.
 */
export function signRelationshipAvatars(
  files: FileStore,
  relationships: EnrichedRelationship[]
): Promise<SignedAvatarUrls> {
  return signAvatarUrls(
    files,
    relationships.map((r) => r.targetPerson)
  )
}
