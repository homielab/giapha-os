import { ConnectorError, type Gateway } from '@/connectors'
import { hallsRepository } from '@/repositories'
import { parseHallInput, type HallError, type HallInput } from '@/utils/hall'
import { isUuid } from '@/utils/uuid'

export type SaveHallResult =
  | { status: 'saved'; id: string }
  /** The form holds something that cannot be stored; nothing was written. */
  | { status: 'invalid'; error: HallError }
  /** `missing`: the database has no hall table yet; `refused`: no row was changed. */
  | { status: 'missing' | 'refused' }

/**
 * Creates the hall, or saves the one `input.id` names: the whole form at once. A new hall
 * comes after the ones there are. Who may is
 * the data source's rule (administrators); a write it turns down, or a hall that is gone,
 * is `refused`. Never rejects.
 */
export async function saveHall(
  gateway: Gateway,
  input: HallInput
): Promise<SaveHallResult> {
  const parsed = parseHallInput(input)
  if ('error' in parsed) return { status: 'invalid', error: parsed.error }

  const halls = hallsRepository(gateway)
  const id = typeof input?.id === 'string' && isUuid(input.id) ? input.id : null
  try {
    const last = async () =>
      Math.max(-1, ...(await halls.list()).map((row) => row.sort_order))
    const write = async (row: typeof parsed.row) =>
      id
        ? (await halls.update(id, row))
          ? id
          : null
        : await halls.create({ ...row, sort_order: (await last()) + 1 })
    let savedId: string | null
    try {
      savedId = await write(parsed.row)
    } catch (error) {
      if (!(error instanceof ConnectorError && error.code === 'missing_column'))
        throw error
      // A database older than the merit book: the rest of the hall is still saved.
      const row = { ...parsed.row }
      delete row.merit_enabled
      delete row.merit_account
      savedId = await write(row)
    }
    return savedId ? { status: 'saved', id: savedId } : { status: 'refused' }
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_table')
      return { status: 'missing' }
    console.error('Failed to save the hall:', error)
    return { status: 'refused' }
  }
}
