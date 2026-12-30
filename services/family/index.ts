import type { Connector, Gateway } from '@/connectors'
import { PERSON_LIST_FIELDS } from '@/core/members/personColumns'
import {
  buildLineageBook,
  type LineageBookPerson
} from '@/core/tree/lineageBook'
import type { Person, Relationship } from '@/core/types'
import { personsRepository, relationshipsRepository } from '@/repositories'
import { computeFamilyStats, STATS_PERSON_COLUMNS } from '@/utils/familyStats'

import { signAvatarUrls } from '../members/avatars'
import { loadFamilySettings } from '../settings'

// What the screens about the whole family load. A failed read of members or relationships
// rejects; avatar addresses and the family settings never do.

const KINSHIP_PERSON_FIELDS = [
  'id',
  'full_name',
  'gender',
  'birth_year',
  'birth_month',
  'birth_day',
  'birth_order',
  'generation',
  'is_in_law',
  'avatar_url',
  'updated_at'
] as const

/**
 * Everyone and how they are linked, for the tree, the list and the lineage tools, with
 * the address of every avatar asked for in one request.
 */
export async function loadFamilyTree(
  connector: Pick<Connector, 'gateway' | 'files'>
) {
  const [persons, relationships] = await Promise.all([
    personsRepository(connector.gateway).listByBirthYear(PERSON_LIST_FIELDS),
    // Whole rows, so a database without the divorce columns yet still opens.
    relationshipsRepository(connector.gateway).listByCreation()
  ])
  return {
    // PERSON_LIST_FIELDS leaves out note/created_at; no view reads them.
    persons: persons as Person[],
    relationships: relationships as Relationship[],
    signedAvatarUrls: await signAvatarUrls(connector.files, persons)
  }
}

/** The numbers of the statistics page, counted from the columns they need. */
export async function loadFamilyStats(gateway: Gateway) {
  const [persons, marriages] = await Promise.all([
    personsRepository(gateway).list(STATS_PERSON_COLUMNS),
    // Whole rows, so a database without the divorce columns yet still has its statistics.
    relationshipsRepository(gateway).list(undefined, { type: 'marriage' })
  ])
  return computeFamilyStats(persons, marriages)
}

/** What "how do I call this relative" is computed from, with the family's own terms. */
export async function loadKinshipSources(
  connector: Pick<Connector, 'gateway' | 'files'>
) {
  const [persons, relationships, settings] = await Promise.all([
    personsRepository(connector.gateway).listByBirthYear(KINSHIP_PERSON_FIELDS),
    // Whole rows, so a database without the divorce columns yet still answers.
    relationshipsRepository(connector.gateway).list(),
    loadFamilySettings(connector.gateway)
  ])
  return {
    persons,
    relationships,
    settings,
    signedAvatarUrls: await signAvatarUrls(connector.files, persons)
  }
}

/** The family book, generation by generation, and the text printed before it. */
export async function loadLineageBook(gateway: Gateway) {
  // Whole rows, so a database without the newest columns yet still prints the book.
  const [persons, relationships, settings] = await Promise.all([
    personsRepository(gateway).listByBirthYear() as Promise<
      LineageBookPerson[]
    >,
    relationshipsRepository(gateway).listByCreation(),
    loadFamilySettings(gateway)
  ])
  return {
    book: buildLineageBook(persons, relationships as Relationship[]),
    introduction: settings.introduction
  }
}
