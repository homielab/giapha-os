import type { TranslationKey, TranslationValues } from '@/lib/i18n/messages'

import type { HallError } from './parse'
import { sceneOccasion } from './scene'
import type { Hall, HallPerson } from './types'

type Translate = (key: TranslationKey, values?: TranslationValues) => string

/** What the edit form says about a hall that cannot be stored. */
export function hallErrorMessage(error: HallError, t: Translate): string {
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
    case 'badMeritAccount':
      return t('hallErrBadMeritAccount')
    case 'badCeremonyDate':
      return t('hallErrBadCeremonyDate', { name: error.name })
  }
}

/**
 * Today's ceremonies and death anniversaries at the hall as one label, written into the
 * offering book in the language of the member who offers.
 */
export function occasionLabel(
  hall: Hall,
  persons: HallPerson[],
  today: Date,
  t: Translate
): string {
  const occasion = sceneOccasion(hall, persons, today)
  return [
    ...occasion.ceremonies,
    ...occasion.anniversaries.map(({ name }) =>
      t('hallOccasionAnniversary', { name })
    )
  ]
    .join(' · ')
    .slice(0, 200)
}
