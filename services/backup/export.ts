import type { Gateway } from '@/connectors'
import {
  customEventsRepository,
  familySettingsRepository,
  galleryRepository,
  hallsRepository,
  personsRepository,
  privateDetailsRepository,
  relationshipsRepository
} from '@/repositories'
import {
  toHallExport,
  toSettingsExport,
  type BackupExtras
} from '@/utils/backupExtras'
import {
  BACKUP_VERSION,
  toCustomEventExport,
  toPersonExport,
  type BackupPayload,
  type CustomEventExport,
  type GalleryTagExport,
  type PersonExport
} from '@/utils/backupPayload'
import { filterBranch } from '@/utils/branchExport'

/**
 * The backup file of the whole tree, or of the branch under `rootId`. Rejects when the tree
 * cannot be read. Tables a database older than the app lacks (photo tags, halls, settings)
 * are left out instead.
 */
export async function exportBackup(
  gateway: Gateway,
  rootId?: string
): Promise<BackupPayload> {
  // Whole rows: a database without the newest columns still exports.
  const persons = (
    (await personsRepository(
      gateway
    ).listByCreation()) as unknown as PersonExport[]
  ).map(toPersonExport)
  const relationships = await relationshipsRepository(gateway).listByCreation([
    'id',
    'type',
    'person_a',
    'person_b',
    'note',
    'created_at',
    'updated_at'
  ])
  const details = (await privateDetailsRepository(gateway).list()).map(
    ({ person_id, phone_number, occupation, current_residence }) => ({
      person_id,
      phone_number,
      occupation,
      current_residence
    })
  )
  const events = (
    (await customEventsRepository(
      gateway
    ).listByDate()) as unknown as CustomEventExport[]
  ).map(toCustomEventExport)

  // No tag table is the same as no tags, not a failed export.
  let tags: GalleryTagExport[] = []
  try {
    tags = (await galleryRepository(gateway).listAllTags()).map(
      ({ gallery_item_id, person_id }) => ({ gallery_item_id, person_id })
    )
  } catch (error) {
    console.error('Gallery tags not exported:', error)
  }

  // Custom events have no member: they are exported in full with any branch.
  const branch = filterBranch({ persons, relationships, details }, rootId)
  const exported = new Set(branch.persons.map((person) => person.id))

  return {
    version: BACKUP_VERSION,
    timestamp: new Date().toISOString(),
    persons: branch.persons,
    relationships: branch.relationships,
    person_details_private: branch.details,
    custom_events: events,
    gallery_item_persons: tags.filter((tag) => exported.has(tag.person_id)),
    // The halls and the family settings, whatever branch is exported.
    ...(await loadExtras(gateway))
  }
}

/** A table that cannot be read leaves its key out; it never fails the export. */
async function loadExtras(gateway: Gateway): Promise<BackupExtras> {
  const extras: BackupExtras = {}
  try {
    extras.ancestral_halls = (await hallsRepository(gateway).list()).flatMap(
      (row) => {
        const hall = toHallExport(row)
        return hall ? [hall] : []
      }
    )
  } catch (error) {
    console.error('Halls not exported:', error)
  }
  try {
    const settings = toSettingsExport(
      await familySettingsRepository(gateway).get()
    )
    if (settings) extras.family_settings = settings
  } catch (error) {
    console.error('Family settings not exported:', error)
  }
  return extras
}
