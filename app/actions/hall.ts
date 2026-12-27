'use server'

import { revalidatePath } from 'next/cache'

import { ConnectorError } from '@/connectors'
import { getGateway } from '@/connectors/cloud/serverConnector'
import { getIsAdmin, getUser } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { hallsRepository } from '@/repositories'
import { offerIncense as recordOffering } from '@/services/hall'
import { vnToday } from '@/utils/dateHelpers'
import { MAX_OFFERED_BY, MAX_PRAYER } from '@/utils/hall/incense'
import { cleanText, parseHallInput, type HallError } from '@/utils/hall/parse'
import { sceneOccasion } from '@/utils/hall/scene'
import type {
  Hall,
  HallInput,
  HallPerson,
  IncenseOffering
} from '@/utils/hall/types'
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

// The events page loads the halls in the browser, each time it is opened.
const HALL_PATHS = ['/dashboard/hall', '/dashboard']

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

  const halls = hallsRepository(await getGateway())
  const id = typeof input?.id === 'string' && isUuid(input.id) ? input.id : null
  let savedId: string | null
  try {
    // Changing no row means the user may not, or the hall is gone.
    savedId = id
      ? (await halls.update(id, parsed.row))
        ? id
        : null
      : await halls.create(parsed.row)
  } catch (error) {
    if (error instanceof ConnectorError && error.code === 'missing_table')
      return { error: t('hallUpgrade') }
    console.error('Failed to save the hall:', error)
    savedId = null
  }
  if (!savedId) return { error: t('hallSaveFailed') }
  for (const path of HALL_PATHS) revalidatePath(path)
  return { id: savedId }
}

/** Today's ceremonies and death anniversaries at the hall, as one label. */
function occasionLabel(
  hall: Hall,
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
  const [{ t }, user, gateway] = await Promise.all([
    getServerTranslations(),
    getUser(),
    getGateway()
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

  const result = await recordOffering(gateway, {
    hallId: input.hallId,
    userId: user.id,
    name,
    prayer,
    forPersonId: input.forPersonId,
    occasion: (hall, persons) => occasionLabel(hall, persons, t)
  })
  if (!('offering' in result))
    return {
      error: t(
        result.status === 'disabled' ? 'hallOfferDisabled' : 'hallOfferFailed'
      )
    }
  if (result.status === 'offered') revalidatePath('/dashboard/hall')
  return { offering: result.offering }
}
