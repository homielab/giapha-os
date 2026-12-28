import type { Connector } from '@/connectors'
import { Person } from '@/core/types'
import type { TranslationKey, TranslationValues } from '@/lib/i18n/messages'
import type { SaveMemberOptions } from '@/services/members'
import type { MemberErrorField } from '@/utils/memberForm/errorField'
import { DeathDateValues, MemberFormFields } from '@/utils/memberFormHelpers'

export interface MemberSaveWarning {
  message: string
  personId: string
}

export interface MemberFormSubmitContext {
  /** Where the member is saved. */
  connector: Pick<Connector, 'gateway' | 'files'>
  /** Shifts the generation of everyone below a member after their own changed. */
  shiftDescendantGenerations: SaveMemberOptions['shiftDescendantGenerations']
  router: { push: (url: string) => void }
  t: (key: TranslationKey, values?: TranslationValues) => string
  isEditing: boolean
  initialData?: Person
  fields: MemberFormFields
  death: {
    currentValues: DeathDateValues
    deathYear: number | ''
    deathMonth: number | ''
    deathDay: number | ''
    deathLunarYear: number | ''
    deathLunarMonth: number | ''
    deathLunarDay: number | ''
  }
  birthYear: number | ''
  birthMonth: number | ''
  birthDay: number | ''
  isDeceased: boolean
  isInLaw: boolean
  birthOrder: number | ''
  generation: number | ''
  otherNames: string
  note: string
  avatarUrl: string
  avatarFile: File | null
  removeExistingAvatar: boolean
  isAdmin: boolean
  privateLoaded?: boolean
  privateFields: {
    phoneNumber: string
    occupation: string
    currentResidence: string
  }
  hasGenerationChanged: boolean
  updateDescendantGenerations: boolean
  setLoading: (value: boolean) => void
  setError: (value: string | null) => void
  /**
   * Called with the field a validation message is about, so the form can open
   * its group and move the focus there.
   */
  onErrorField?: (field: MemberErrorField) => void
  /**
   * Shows "saved, but…" warnings; the form stays open until the user
   * continues (finishMemberSave).
   */
  setWarning: (value: MemberSaveWarning | null) => void
  /**
   * Asks before saving something that only looks wrong (a possible duplicate,
   * a father who died long before a birth). The form repeats the submit with
   * `confirmed` set when the user continues.
   */
  setConfirmation: (value: string | null) => void
  /** The user accepted the confirmation: skip the checks that ask. */
  confirmed?: boolean
  onSuccess?: (personId: string) => void
  /**
   * The person was changed by someone else since the form loaded: the form
   * offers a reload (nothing was saved).
   */
  setChanged?: (value: boolean) => void
  /** A new member was inserted but a later step failed: switch to edit mode. */
  onCreated?: (person: Person) => void
  /**
   * An existing member was updated but a later step failed or warned: the
   * form's reference `updated_at` moves to this value so "save again" works.
   */
  onUpdated?: (updatedAt: string) => void
}
