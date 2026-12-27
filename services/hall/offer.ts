import {
  ConnectorError,
  INCENSE_DISABLED,
  INCENSE_STILL_BURNING,
  type Gateway
} from '@/connectors'
import { hallsRepository } from '@/repositories'
import {
  hallFromRow,
  INCENSE_BURN_MS,
  MAX_OFFERED_BY,
  MAX_PRAYER,
  offeringFromRow,
  type Hall,
  type HallPerson,
  type IncenseOffering
} from '@/utils/hall'
import { cleanText } from '@/utils/hall/parse'
import { isUuid } from '@/utils/uuid'

import { loadHallPerson, loadHallPersons } from './load'

export interface OfferIncenseInput {
  hallId: string
  userId: string
  /** The name the offering is made in, as typed. */
  name: string
  /** Only the member reads it; empty for none. */
  prayer: string
  /** The member whose death anniversary brought the visitor here, if any. */
  forPersonId?: string | null
  /** Names today's occasion at the hall (ceremonies, anniversaries), for the offering book. */
  occasion: (hall: Hall, persons: HallPerson[]) => string
  now?: number
}

export type OfferIncenseResult =
  /** `offered`: recorded now; `burning`: the member's incense of the last hour is kept. */
  | { status: 'offered' | 'burning'; offering: IncenseOffering }
  | { status: 'disabled' | 'failed' }
  /** What was typed cannot be stored; nothing was read or written. */
  | { status: 'name_required' }
  | { status: 'too_long'; max: number }

/**
 * Offers incense at a hall in a member's name. Incense of the same member that is still
 * burning is kept: no second offering is recorded within the hour. The offering stands
 * without its prayer, so a prayer that could not be saved is only logged.
 */
export async function offerIncense(
  gateway: Gateway,
  input: OfferIncenseInput
): Promise<OfferIncenseResult> {
  const halls = hallsRepository(gateway)
  const failed = { status: 'failed' } as const
  if (!isUuid(String(input.hallId)) || !isUuid(String(input.userId)))
    return failed

  const name = cleanText(input.name)
  if (!name) return { status: 'name_required' }
  if (name.length > MAX_OFFERED_BY)
    return { status: 'too_long', max: MAX_OFFERED_BY }
  const prayer = cleanText(input.prayer, true)
  if (prayer.length > MAX_PRAYER) return { status: 'too_long', max: MAX_PRAYER }

  let hall: Hall
  try {
    const row = await halls.get(input.hallId)
    if (!row) return failed
    hall = hallFromRow(row)
  } catch {
    return failed
  }
  if (!hall.incenseEnabled) return { status: 'disabled' }

  try {
    const since = new Date((input.now ?? Date.now()) - INCENSE_BURN_MS)
    const burning = await halls.latestOffering(
      hall.id,
      input.userId,
      since.toISOString()
    )
    if (burning)
      return { status: 'burning', offering: offeringFromRow(burning) }
  } catch {
    return failed
  }

  const persons = [...(await loadHallPersons(gateway, hall)).values()]
  const forPersonId = input.forPersonId
  if (
    typeof forPersonId === 'string' &&
    isUuid(forPersonId) &&
    !persons.some((p) => p.id === forPersonId)
  ) {
    const person = await loadHallPerson(gateway, forPersonId)
    if (person) persons.push(person)
  }

  let offering: IncenseOffering
  try {
    const row = await halls.createOffering({
      hall_id: hall.id,
      user_id: input.userId,
      offered_by: name,
      occasion: input.occasion(hall, persons)
    })
    if (!row) return failed
    offering = offeringFromRow(row)
  } catch (error) {
    // The database checks both rules again; these answers come when something changed
    // since the checks above.
    const rule = error instanceof ConnectorError ? error.rule : undefined
    if (rule === INCENSE_DISABLED) return { status: 'disabled' }
    if (rule === INCENSE_STILL_BURNING) {
      const latest = await halls
        .latestOffering(hall.id, input.userId)
        .catch(() => null)
      if (latest)
        return { status: 'burning', offering: offeringFromRow(latest) }
    }
    console.error('Failed to record an offering:', error)
    return failed
  }

  if (prayer) {
    try {
      await halls.createPrayer({
        offering_id: offering.id,
        user_id: input.userId,
        prayer
      })
    } catch (error) {
      console.error('Failed to save a prayer:', error)
    }
  }
  return { status: 'offered', offering }
}
