import {
  ConnectorError,
  type Connector,
  type Gateway,
  type RestoreCounts,
  type RestoreExtras
} from '@/connectors'
import type { NewRow, TableName } from '@/core'
import {
  customEventsRepository,
  familySettingsRepository,
  hallsRepository,
  personsRepository,
  privateDetailsRepository,
  relationshipsRepository
} from '@/repositories'
import { remapImportIds } from '@/utils/appendImport'
import { toHallExport, toSettingsExport } from '@/utils/backupExtras'
import {
  buildRestorePayload,
  legacyCustomEventRows,
  legacyPersonRows,
  type ImportPayload,
  type RestorePayload
} from '@/utils/backupPayload'

type TreeTable =
  'persons' | 'relationships' | 'person_details_private' | 'custom_events'

/** The restore for databases without the procedure stopped here; earlier steps stay done. */
export class LegacyRestoreError extends Error {
  constructor(
    readonly step: 'delete' | 'insert',
    readonly table: TreeTable,
    /** Which chunk of rows (from 1) an insert failed at. */
    readonly chunk: number,
    cause: unknown
  ) {
    super(cause instanceof Error ? cause.message : String(cause), { cause })
    this.name = 'LegacyRestoreError'
  }
}

export interface RestoreOutcome {
  imported: RestoreCounts
  /** The database is older than the app: restored step by step, not as one transaction. */
  legacy: boolean
  /** False: the tree was restored, the halls or the settings of the file were not. */
  extrasRestored: boolean
}

/**
 * Replaces the tree by an import file that was validated already, as one transaction when
 * the data source can. Rejects with the data source's error when nothing was changed, with
 * a `LegacyRestoreError` when the step-by-step restore of an old database stopped half-way.
 */
export async function restoreBackup(
  connector: Pick<Connector, 'gateway' | 'procedures'>,
  file: ImportPayload
): Promise<RestoreOutcome> {
  const payload = buildRestorePayload(file)
  const extras = extrasOf(file)

  let imported: RestoreCounts
  let legacy = false
  let extrasRestored = false
  try {
    const done = await connector.procedures.restoreBackup(payload, extras)
    imported = done.counts
    extrasRestored = done.extrasRestored
  } catch (error) {
    if (!(
      error instanceof ConnectorError && error.code === 'missing_procedure'
    ))
      throw error
    imported = await legacyRestore(connector.gateway, payload)
    legacy = true
  }

  // Outside the transaction: a failure leaves the restored tree in place.
  if (!extrasRestored)
    extrasRestored = await writeExtras(connector.gateway, extras)
  return { imported, legacy, extrasRestored }
}

/**
 * Adds an import file to the tree under new ids, in one transaction. Nothing stored is
 * changed; there is no step-by-step fallback (half an import is hard to undo by hand).
 */
export function appendImport(
  connector: Pick<Connector, 'procedures'>,
  file: ImportPayload
): Promise<RestoreCounts> {
  return connector.procedures.appendImport(
    buildRestorePayload(remapImportIds(file))
  )
}

/** The halls and settings of a file; a key it lacks (or cannot be used) is left out. */
function extrasOf(file: ImportPayload): RestoreExtras {
  const extras: RestoreExtras = {}
  if (Array.isArray(file.ancestral_halls))
    extras.halls = file.ancestral_halls.flatMap((hall) => {
      const row = toHallExport(hall)
      return row ? [row] : []
    })
  const settings =
    file.family_settings === undefined
      ? null
      : toSettingsExport(file.family_settings)
  if (settings) extras.settings = settings
  return extras
}

async function writeExtras(gateway: Gateway, extras: RestoreExtras) {
  let ok = true
  const fail = (what: string, error?: unknown) => {
    console.error(`${what} not restored:`, error ?? 'no row changed')
    ok = false
  }
  if (extras.halls) {
    try {
      const rows = extras.halls as unknown as (NewRow<'ancestral_halls'> & {
        id: string
      })[]
      if (!(await hallsRepository(gateway).replaceAll(rows))) fail('Halls')
    } catch (error) {
      fail('Halls', error)
    }
  }
  if (extras.settings) {
    try {
      const saved = await familySettingsRepository(gateway).update(
        extras.settings as NewRow<'family_settings'>
      )
      if (!saved) fail('Family settings')
    } catch (error) {
      fail('Family settings', error)
    }
  }
  return ok
}

const CHUNK = 200

/** Deletes then inserts in chunks, without a transaction. */
async function legacyRestore(
  gateway: Gateway,
  payload: RestorePayload
): Promise<RestoreCounts> {
  const persons = personsRepository(gateway)
  const relationships = relationshipsRepository(gateway)
  const details = privateDetailsRepository(gateway)
  const events = customEventsRepository(gateway)

  // In the order the foreign keys allow.
  const deletions: [TreeTable, () => Promise<void>][] = [
    ['custom_events', events.removeAll],
    ['relationships', relationships.removeAll],
    ['person_details_private', details.removeAll],
    ['persons', persons.removeAll]
  ]
  for (const [table, removeAll] of deletions) {
    try {
      await removeAll()
    } catch (error) {
      throw new LegacyRestoreError('delete', table, 0, error)
    }
  }

  const insert = async <T extends TableName & TreeTable>(
    table: T,
    rows: readonly object[],
    create: (rows: readonly NewRow<T>[]) => Promise<unknown>
  ) => {
    for (let i = 0; i < rows.length; i += CHUNK) {
      try {
        await create(rows.slice(i, i + CHUNK) as NewRow<T>[])
      } catch (error) {
        throw new LegacyRestoreError('insert', table, i / CHUNK + 1, error)
      }
    }
  }
  await insert('persons', legacyPersonRows(payload.persons), persons.createMany)
  await insert('relationships', payload.relationships, relationships.create)
  await insert(
    'person_details_private',
    payload.person_details_private,
    details.createMany
  )
  await insert(
    'custom_events',
    legacyCustomEventRows(payload.custom_events),
    events.createMany
  )
  return payload.counts
}
