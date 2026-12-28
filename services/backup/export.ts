import type { Gateway } from '@/connectors'
import { toGalleryItemExport } from '@/core/backup/backupGallery'
import { filterBranch } from '@/core/tree/branchExport'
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
  meritToExport,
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
import { meritEntryFromRow } from '@/utils/hall/merit'

/**
 * The backup file of the whole tree, or of the branch under `rootId`. Rejects when the tree
 * cannot be read. Tables a database older than the app lacks (photo tags, halls, settings,
 * gallery) are left out instead. The photo files are added by `buildBackupArchive`.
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
    // The halls, the family settings and the gallery, whatever branch is exported.
    ...(await loadExtras(gateway)),
    ...(await loadGallery(gateway))
  }
}

/** The gallery rows; without the table the key is left out, it never fails the export. */
async function loadGallery(
  gateway: Gateway
): Promise<Pick<BackupPayload, 'gallery_items'>> {
  try {
    return {
      gallery_items: (await galleryRepository(gateway).listAll()).flatMap(
        (row) => {
          const item = toGalleryItemExport(row)
          return item ? [item] : []
        }
      )
    }
  } catch (error) {
    console.error('Gallery not exported:', error)
    return {}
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
    // An entry needs its hall in the same file (a restore refuses the file otherwise): no
    // halls read, no book.
    const exported = extras.ancestral_halls
    if (exported) {
      const hallIds = new Set(exported.map((hall) => hall.id))
      const halls = hallsRepository(gateway)
      const hidden = new Map(
        (await halls.listMeritPrivate()).map((row) => [row.entry_id, row])
      )
      extras.hall_merit_entries = (await halls.listMeritEntries())
        .filter((row) => hallIds.has(row.hall_id))
        .map((row) => meritToExport(meritEntryFromRow(row, hidden.get(row.id))))
    }
  } catch (error) {
    console.error('Merit book not exported:', error)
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
