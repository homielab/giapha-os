import type {
  DeathDateValues,
  MemberValidationError,
  TooLongText
} from '@/utils/memberFormHelpers'

/** The `id` of the form control a validation message is about. */
export type MemberErrorField =
  | 'member-full-name'
  | 'member-birth-day'
  | 'member-lunar-death-day'
  | 'member-death-day'
  | 'member-birth-order'
  | 'member-generation'
  | 'member-other-names'
  | 'member-note'
  | 'member-burial-place'
  | 'member-phone'
  | 'member-occupation'
  | 'member-residence'

const TOO_LONG: Record<TooLongText['label'], MemberErrorField> = {
  fullName: 'member-full-name',
  otherNames: 'member-other-names',
  note: 'member-note',
  burialPlace: 'member-burial-place',
  phone: 'member-phone',
  occupation: 'member-occupation',
  residence: 'member-residence'
}

export const tooLongField = (label: TooLongText['label']) => TOO_LONG[label]

const isShort = (year: number | '') => year !== '' && year < 1000

/**
 * Where to send the reader for a validation message, so the form can open the
 * field's group and focus it. Date fields are named by their first input.
 */
export function validationErrorField(
  error: NonNullable<MemberValidationError>,
  values: {
    birthDay: number | ''
    birthMonth: number | ''
    birthYear: number | ''
    birthOrder: number | ''
    death: DeathDateValues
  }
): MemberErrorField {
  const { death } = values
  switch (error) {
    case 'fullNameRequired':
      return 'member-full-name'
    case 'invalidWholeNumber':
      return Number.isInteger(values.birthOrder) || values.birthOrder === ''
        ? 'member-generation'
        : 'member-birth-order'
    case 'invalidBirthDate':
    case 'birthInFuture':
      return 'member-birth-day'
    case 'invalidLunarDate':
      return 'member-lunar-death-day'
    case 'yearNotFourDigits':
      if (isShort(values.birthYear)) return 'member-birth-day'
      return isShort(death.lunarYear)
        ? 'member-lunar-death-day'
        : 'member-death-day'
    case 'dayNeedsMonth':
      if (values.birthDay !== '' && values.birthMonth === '')
        return 'member-birth-day'
      return death.lunarDay !== '' && death.lunarMonth === ''
        ? 'member-lunar-death-day'
        : 'member-death-day'
    default:
      return 'member-death-day'
  }
}
