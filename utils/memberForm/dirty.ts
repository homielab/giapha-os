import type { MemberFormInitialValues } from '@/utils/memberFormInit'

export type MemberFormValues = Omit<
  MemberFormInitialValues,
  'updateDescendantGenerations'
>

function same(a: unknown, b: unknown): boolean {
  if (typeof a === 'string' && typeof b === 'string') {
    return a.trim() === b.trim()
  }
  return a === b
}

const MEMBER_FORM_FIELDS: Record<keyof MemberFormValues, true> = {
  fullName: true,
  otherNames: true,
  gender: true,
  birthYear: true,
  birthMonth: true,
  birthDay: true,
  deathYear: true,
  deathMonth: true,
  deathDay: true,
  deathLunarYear: true,
  deathLunarMonth: true,
  deathLunarDay: true,
  isDeceased: true,
  burialPlace: true,
  isInLaw: true,
  birthOrder: true,
  generation: true,
  note: true,
  phoneNumber: true,
  occupation: true,
  currentResidence: true
}
const MEMBER_FORM_KEYS = Object.keys(
  MEMBER_FORM_FIELDS
) as (keyof MemberFormValues)[]

/**
 * True when the member form holds changes the user would lose by leaving:
 * any field differs from its initial value (ignoring leading/trailing
 * spaces), or an avatar was picked or removed.
 */
export function isFormDirty(
  initial: MemberFormValues,
  current: MemberFormValues,
  avatarChanged = false
): boolean {
  if (avatarChanged) return true
  return MEMBER_FORM_KEYS.some((key) => !same(initial[key], current[key]))
}
