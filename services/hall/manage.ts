import { ConnectorError, type Gateway } from '@/connectors'
import { hallsRepository } from '@/repositories'
import { isUuid } from '@/utils/uuid'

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

/**
 * Puts the halls in the order of `ids` (every hall, first to last). `false`: one of them
 * was not written, so the order may be partly the old one; read the halls again. Never
 * rejects.
 */
export async function reorderHalls(
  gateway: Gateway,
  ids: readonly string[]
): Promise<boolean> {
  if (new Set(ids).size !== ids.length || !ids.every((id) => isUuid(id)))
    return false
  const halls = hallsRepository(gateway)
  try {
    for (const [index, id] of ids.entries())
      if (!(await halls.update(id, { sort_order: index }))) return false
    return true
  } catch (error) {
    console.error('Failed to reorder the halls:', error)
    return false
  }
}
