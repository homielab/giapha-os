import { ConnectorError, type Gateway } from '@/connectors'
import { hallsRepository } from '@/repositories'
import { isUuid } from '@/utils/uuid'

import type { HallLink } from './load'

/** `missing`: the database has no hall table yet; `refused`: no hall was deleted. */
export type DeleteHallResult = 'deleted' | 'refused' | 'missing'

/**
 * Deletes a hall with the incense offered there and the prayers that went with it; its
 * photos stay in the gallery, no longer marked as the hall's. Who may is the data source's
 * rule (administrators); a delete it turns down, or a hall that is gone, is `refused`.
 * Never rejects.
 */
export async function deleteHall(
  gateway: Gateway,
  id: string
): Promise<DeleteHallResult> {
  if (!isUuid(String(id))) return 'refused'
  try {
    return (await hallsRepository(gateway).remove(id)) ? 'deleted' : 'refused'
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_table')
      return 'missing'
    console.error('Failed to delete the hall:', error)
    return 'refused'
  }
}

export type ReorderHallsResult =
  | { saved: true }
  /**
   * `stored`: the halls as the database holds them now, to show instead of the order that
   * was asked for; `null` when they could not be read either.
   */
  | { saved: false; stored: HallLink[] | null }

/**
 * Puts the halls in the order of `ids` (every hall, first to last). Not one transaction:
 * when a hall was not written the order may be partly the new one, so the answer carries
 * what is stored. Never rejects.
 */
export async function reorderHalls(
  gateway: Gateway,
  ids: readonly string[]
): Promise<ReorderHallsResult> {
  // Nothing was written: the order on screen before the move is still the stored one.
  if (new Set(ids).size !== ids.length || !ids.every((id) => isUuid(id)))
    return { saved: false, stored: null }
  const halls = hallsRepository(gateway)
  try {
    let written = true
    for (const [index, id] of ids.entries()) {
      written = await halls.update(id, { sort_order: index })
      if (!written) break
    }
    if (written) return { saved: true }
  } catch (error) {
    console.error('Failed to reorder the halls:', error)
  }
  try {
    const rows = await halls.list()
    return { saved: false, stored: rows.map(({ id, name }) => ({ id, name })) }
  } catch (error) {
    console.error('Failed to read the halls after a failed reorder:', error)
    return { saved: false, stored: null }
  }
}
