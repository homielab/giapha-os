'use server'

import { revalidatePath } from 'next/cache'

import { getServerTranslations } from '@/lib/i18n/server'
import { vnToday } from '@/utils/dateHelpers'
import { EVENT_PERSON_COLUMNS } from '@/utils/eventPersons'
import { isMissingTable } from '@/utils/familySettings'
import {
  INCENSE_BURN_MS,
  MAX_OFFERED_BY,
  MAX_PRAYER,
  offeringFromRow
} from '@/utils/hall/incense'
import {
  HALLS_TABLE,
  loadHallPersons,
  OFFERINGS_TABLE,
  PRAYERS_TABLE,
  type HallPerson
} from '@/utils/hall/load'
import { cleanText, parseHallInput, type HallError } from '@/utils/hall/parse'
import { hallFromRow } from '@/utils/hall/read'
import { sceneOccasion } from '@/utils/hall/scene'
import type { HallInput, IncenseOffering } from '@/utils/hall/types'
import {
  hasErrorCode,
  INCENSE_DISABLED,
  INCENSE_STILL_BURNING
} from '@/utils/supabase/databaseRules'
import { getIsAdmin, getSupabase, getUser } from '@/utils/supabase/queries'
import { isUuid } from '@/utils/uuid'

type Translate = Awaited<ReturnType<typeof getServerTranslations>>['t']

function hallErrorMessage(error: HallError, t: Translate): string {
  switch (error.code) {
    case 'nameRequired':
      return t('hallErrNameRequired')
    case 'tooLong':
      return t('hallErrTooLong', { max: error.max })
    case 'tooMany':
      return t('hallErrTooMany', { max: error.max })
    case 'badYear':
      return t('hallErrBadYear')
    case 'badMapUrl':
      return t('hallErrBadMapUrl')
    case 'badCeremonyDate':
      return t('hallErrBadCeremonyDate', { name: error.name })
  }
}

const HALL_PATHS = ['/dashboard/hall', '/dashboard/events', '/dashboard']

/** Creates the hall, or saves it when `input.id` is given. Admins only. */
export async function saveHall(
  input: HallInput
): Promise<{ error?: string; id?: string }> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) return { error: t('dataAccessDenied') }

  const parsed = parseHallInput(input)
  if ('error' in parsed) return { error: hallErrorMessage(parsed.error, t) }

  const supabase = await getSupabase()
  const id = typeof input?.id === 'string' && isUuid(input.id) ? input.id : null
  const { data, error } = id
    ? await supabase
        .from(HALLS_TABLE)
        .update(parsed.row)
        .eq('id', id)
        .select('id')
    : await supabase.from(HALLS_TABLE).insert([parsed.row]).select('id')
  if (isMissingTable(error)) return { error: t('hallUpgrade') }
  // Row-level security refuses a write by changing no row.
  if (error || !data?.length) {
    if (error) console.error('Failed to save the hall:', error.message)
    return { error: t('hallSaveFailed') }
  }
  for (const path of HALL_PATHS) revalidatePath(path)
  return { id: data[0].id as string }
}

/** Today's ceremonies and death anniversaries at the hall, as one label. */
function occasionLabel(
  hall: ReturnType<typeof hallFromRow>,
  persons: HallPerson[],
  t: Translate
): string {
  const today = sceneOccasion(hall, persons, vnToday())
  return [
    ...today.ceremonies,
    ...today.anniversaries.map(({ name }) =>
      t('hallOccasionAnniversary', { name })
    )
  ]
    .join(' · ')
    .slice(0, 200)
}

/**
 * Offers incense at a hall in the member's name, with an optional prayer
 * only they can read. Incense still burning from the same member is kept:
 * no second offering is recorded within the hour. `forPersonId` is the
 * member whose death anniversary brought them here, if any.
 */
export async function offerIncense(input: {
  hallId: string
  name: string
  prayer?: string
  forPersonId?: string | null
}): Promise<{ error?: string; offering?: IncenseOffering }> {
  const [{ t }, user, supabase] = await Promise.all([
    getServerTranslations(),
    getUser(),
    getSupabase()
  ])
  if (!user) return { error: t('hallOfferFailed') }
  if (!input || !isUuid(String(input.hallId)))
    return { error: t('hallOfferFailed') }

  const name = cleanText(input.name)
  if (!name) return { error: t('hallOfferNameRequired') }
  if (name.length > MAX_OFFERED_BY)
    return { error: t('hallErrTooLong', { max: MAX_OFFERED_BY }) }
  const prayer = cleanText(input.prayer, true)
  if (prayer.length > MAX_PRAYER)
    return { error: t('hallErrTooLong', { max: MAX_PRAYER }) }

  const { data: hallRow, error: hallError } = await supabase
    .from(HALLS_TABLE)
    .select('*')
    .eq('id', input.hallId)
    .maybeSingle()
  if (hallError || !hallRow) return { error: t('hallOfferFailed') }
  const hall = hallFromRow(hallRow)
  if (!hall.incenseEnabled) return { error: t('hallOfferDisabled') }

  // The member's latest offering at this hall, lit at or after `since`.
  const ownOffering = (since?: string) => {
    const query = supabase
      .from(OFFERINGS_TABLE)
      .select('id, user_id, offered_by, occasion, lit_at')
      .eq('hall_id', hall.id)
      .eq('user_id', user.id)
    return (since ? query.gte('lit_at', since) : query)
      .order('lit_at', { ascending: false })
      .limit(1)
  }
  const { data: burning, error: burningError } = await ownOffering(
    new Date(Date.now() - INCENSE_BURN_MS).toISOString()
  )
  if (burningError) return { error: t('hallOfferFailed') }
  if (burning?.length) return { offering: offeringFromRow(burning[0]) }

  const persons = [...(await loadHallPersons(supabase, hall)).values()]
  const forPersonId = input.forPersonId
  if (
    typeof forPersonId === 'string' &&
    isUuid(forPersonId) &&
    !persons.some((p) => p.id === forPersonId)
  ) {
    const { data: person } = await supabase
      .from('persons')
      .select(`${EVENT_PERSON_COLUMNS}, generation`)
      .eq('id', forPersonId)
      .maybeSingle()
    if (person) persons.push(person as unknown as HallPerson)
  }

  const { data, error } = await supabase
    .from(OFFERINGS_TABLE)
    .insert([
      {
        hall_id: hall.id,
        user_id: user.id,
        offered_by: name,
        occasion: occasionLabel(hall, persons, t)
      }
    ])
    .select('id, user_id, offered_by, occasion, lit_at')
  // The database checks both rules again and sets the time itself; these
  // answers come when something changed since the checks above.
  if (hasErrorCode(error, INCENSE_DISABLED))
    return { error: t('hallOfferDisabled') }
  if (hasErrorCode(error, INCENSE_STILL_BURNING)) {
    const { data: latest } = await ownOffering()
    if (latest?.length) return { offering: offeringFromRow(latest[0]) }
  }
  if (error || !data?.length) {
    if (error) console.error('Failed to record an offering:', error.message)
    return { error: t('hallOfferFailed') }
  }
  const offering = offeringFromRow(data[0])

  // The offering stands without its prayer: a failure here is only logged.
  if (prayer) {
    const { error: prayerError } = await supabase
      .from(PRAYERS_TABLE)
      .insert([{ offering_id: offering.id, user_id: user.id, prayer }])
    if (prayerError)
      console.error('Failed to save a prayer:', prayerError.message)
  }
  revalidatePath('/dashboard/hall')
  return { offering }
}
