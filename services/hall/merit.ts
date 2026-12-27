import { ConnectorError, type Gateway } from '@/connectors'
import { hallsRepository } from '@/repositories'
import {
  meritEntryFromRow,
  meritRows,
  parseMeritEntry,
  type MeritEntry,
  type MeritEntryInput,
  type MeritError
} from '@/utils/hall'
import { isUuid } from '@/utils/uuid'

/**
 * The merit book of a hall, newest first. An administrator also reads who gave the
 * anonymous entries; for everyone else those have no name. Never throws: a database
 * without the book (older than the app) has an empty one; `null` when the book, or its
 * names kept apart, could not be read (an entry shown without its name would lose it for
 * good the next time it is saved, and an empty book invites recording it all again).
 */
export async function loadMeritBook(
  gateway: Gateway,
  hallId: string
): Promise<MeritEntry[] | null> {
  const halls = hallsRepository(gateway)
  try {
    const rows = await halls.listMeritEntries(hallId)
    const hidden = rows.some((row) => row.anonymous)
      ? await halls.listMeritPrivate()
      : []
    const byEntry = new Map(hidden.map((row) => [row.entry_id, row]))
    return rows.map((row) => meritEntryFromRow(row, byEntry.get(row.id)))
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_table')
      return []
    console.error('Failed to load the merit book:', error)
    return null
  }
}

export type SaveMeritResult =
  | { status: 'saved'; id: string }
  /** The form holds something that cannot be stored; nothing was written. */
  | { status: 'invalid'; error: MeritError }
  /** `missing`: the database has no merit book yet; `refused`: no row was changed. */
  | { status: 'missing' | 'refused' }

/**
 * Records a contribution, or saves the entry `input.id` names. Who may is the data
 * source's rule (administrators). The name of an anonymous entry is written apart before
 * it leaves the row members read, and comes back to it before the copy apart goes, so a
 * save that stops half-way never shows a name that was to be hidden. Never rejects.
 */
export async function saveMeritEntry(
  gateway: Gateway,
  input: MeritEntryInput
): Promise<SaveMeritResult> {
  let parsed: ReturnType<typeof parseMeritEntry>
  try {
    parsed = parseMeritEntry(input)
  } catch {
    return { status: 'refused' }
  }
  if ('error' in parsed) return { status: 'invalid', error: parsed.error }
  const { entry, hidden } = meritRows(parsed.entry)
  const halls = hallsRepository(gateway)
  const id = typeof input?.id === 'string' && isUuid(input.id) ? input.id : null
  try {
    if (!id) {
      const created = await halls.createMeritEntry(entry)
      if (!created) return { status: 'refused' }
      if (hidden) {
        const named = await halls
          .setMeritPrivate({ entry_id: created, ...hidden })
          .catch((error: unknown) => {
            console.error('Failed to store who gave the merit entry:', error)
            return false
          })
        if (!named) {
          // Not left behind without its name: recording it again would count it twice.
          await halls.removeMeritEntry(created)
          return { status: 'refused' }
        }
      }
      return { status: 'saved', id: created }
    }
    if (hidden && !(await halls.setMeritPrivate({ entry_id: id, ...hidden })))
      return { status: 'refused' }
    if (!(await halls.updateMeritEntry(id, entry))) return { status: 'refused' }
    if (!hidden) await halls.removeMeritPrivate(id)
    return { status: 'saved', id }
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_table')
      return { status: 'missing' }
    console.error('Failed to save the merit entry:', error)
    return { status: 'refused' }
  }
}

/** `false`: no such entry, or the user may not delete it. Never rejects. */
export async function deleteMeritEntry(
  gateway: Gateway,
  id: string
): Promise<boolean> {
  if (!isUuid(String(id))) return false
  try {
    return await hallsRepository(gateway).removeMeritEntry(id)
  } catch (error) {
    console.error('Failed to delete the merit entry:', error)
    return false
  }
}
