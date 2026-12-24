import type { Connector, Gateway, MergeSummary } from '@/connectors'
import {
  personsRepository,
  privateDetailsRepository,
  relationshipsRepository
} from '@/repositories'
import {
  previewMerge,
  type MergePerson,
  type MergePreview,
  type MergeRelationshipRow
} from '@/utils/mergePersons'

import { removeMergedAvatar } from './avatars'

/**
 * What merging `dropId` into `keepId` would do, read-only. `null`: one of the two members
 * is not there.
 */
export async function loadMergePreview(
  gateway: Gateway,
  keepId: string,
  dropId: string
): Promise<MergePreview | null> {
  const persons = personsRepository(gateway)
  const relationships = relationshipsRepository(gateway)
  const pair = [keepId, dropId]
  const [personRows, pairLinks, privateRows] = await Promise.all([
    // Whole rows: a database without the newest columns still previews.
    persons.listByIds(pair) as Promise<MergePerson[]>,
    relationships.listOf(pair, [
      'id',
      'type',
      'person_a',
      'person_b'
    ]) as Promise<MergeRelationshipRow[]>,
    privateDetailsRepository(gateway).listOf(pair)
  ])
  const keep = personRows.find((person) => person.id === keepId)
  const drop = personRows.find((person) => person.id === dropId)
  if (!keep || !drop) return null

  // For the warnings: the gender of both members' birth parents and every parent-child
  // link (a loop can run through grandparents).
  const parentIds = [
    ...new Set(
      pairLinks
        .filter(
          (link) =>
            link.type === 'biological_child' && pair.includes(link.person_b)
        )
        .map((link) => link.person_a)
    )
  ]
  const [parents, lineage] = await Promise.all([
    persons.listByIds(parentIds, ['id', 'gender']),
    relationships.listParentChild(['person_a', 'person_b', 'type'])
  ])
  const genders: Record<string, string | null> = {}
  for (const parent of parents) genders[parent.id] = parent.gender

  const preview = previewMerge({
    keep,
    drop,
    relationships: pairLinks,
    privateKeep: privateRows.find((row) => row.person_id === keepId) ?? null,
    privateDrop: privateRows.find((row) => row.person_id === dropId) ?? null,
    lineage,
    genders
  })

  // Names of everyone on the other end of the affected relationships.
  const others = await persons.listByIds(
    [
      ...new Set(
        [
          ...preview.moved,
          ...preview.droppedPair,
          ...preview.droppedDuplicates
        ].map((link) => link.otherId)
      )
    ],
    ['id', 'full_name']
  )
  const names = new Map(others.map((row) => [row.id, row.full_name]))
  const withNames = (rows: MergePreview['moved']): MergePreview['moved'] =>
    rows.map((row) => ({ ...row, otherName: names.get(row.otherId) ?? '' }))

  return {
    ...preview,
    moved: withNames(preview.moved),
    droppedPair: withNames(preview.droppedPair),
    droppedDuplicates: withNames(preview.droppedDuplicates)
  }
}

/**
 * Merges the member `dropId` into `keepId` in one transaction (there is no undo), then
 * removes the avatar file nobody uses any more. Rejects with the data source's error when
 * nothing was merged.
 */
export async function mergeMembers(
  connector: Pick<Connector, 'gateway' | 'files' | 'procedures'>,
  keepId: string,
  dropId: string
): Promise<MergeSummary> {
  // The dropped row is gone after the merge: read its avatar first.
  const dropped = await personsRepository(connector.gateway).get(dropId, [
    'avatar_url'
  ])
  const summary = await connector.procedures.mergePersons(keepId, dropId)
  if (dropped?.avatar_url)
    await removeMergedAvatar(connector, dropped.avatar_url)
  return summary
}
