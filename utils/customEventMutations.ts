import type { CustomEventRecord } from '@/utils/eventHelpers'
import { isHallEventId } from '@/utils/hall/ceremonies'

/**
 * Only the creator of an event or an admin may change it.
 * A ceremony of the ancestral hall is edited with the hall, never here.
 */
export function canEditCustomEvent(
  event: Pick<CustomEventRecord, 'created_by'> & { id?: string },
  userId: string | null | undefined,
  isAdmin: boolean
): boolean {
  if (isHallEventId(event.id)) return false
  if (isAdmin) return true
  return Boolean(userId) && event.created_by === userId
}
