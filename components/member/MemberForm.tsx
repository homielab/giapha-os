'use client'

import { Card } from '@homielab/vui-react/card'
import { m } from 'framer-motion'
import { useRouter } from 'next/navigation'
import {
  Ref,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react'

import DiscardChangesDialog from '@/components/member/DiscardChangesDialog'
import MemberAvatarField from '@/components/member/MemberAvatarField'
import MemberAvatarUrl from '@/components/member/MemberAvatarUrl'
import MemberDeathFields from '@/components/member/MemberDeathFields'
import MemberFamilyFields from '@/components/member/MemberFamilyFields'
import MemberFormFooter from '@/components/member/MemberFormFooter'
import MemberFormGroup from '@/components/member/MemberFormGroup'
import { formSectionVariants } from '@/components/member/memberFormStyles'
import MemberMainFields from '@/components/member/MemberMainFields'
import MemberMoreFields from '@/components/member/MemberMoreFields'
import MemberPrivateFields from '@/components/member/MemberPrivateFields'
import { Gender, Person } from '@/core/types'
import { useDeathDates } from '@/hooks/useDeathDates'
import { useMemberAvatar } from '@/hooks/useMemberAvatar'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { shiftDescendantGenerations } from '@/services/members'
import {
  finishMemberSave,
  isFormDirty,
  MemberErrorField,
  MemberSaveWarning,
  saveBaseline,
  shiftGenerationsError,
  submitMemberForm
} from '@/utils/memberForm'
import { markInvalid, MEMBER_ERROR_ID } from '@/utils/memberForm/markInvalid'
import {
  getMemberFormInitialValues,
  hasGenerationChanged,
  toNumberOrEmpty
} from '@/utils/memberFormInit'

/** Leaves the form through `then`, after asking when there are unsaved changes. */
export type RequestLeave = (then: () => void) => void

interface MemberFormProps {
  initialData?: Person
  isEditing?: boolean
  isAdmin?: boolean
  /**
   * False when the private details failed to load: their fields are locked and
   * saving leaves the stored details untouched.
   */
  privateLoaded?: boolean
  /** Level of the group titles: `h3` where the form sits under an `h2` (the dialog). */
  groupHeading?: 'h2' | 'h3'
  /** Called with the saved person's ID after a successful save. Overrides default router.push. */
  onSuccess?: (personId: string) => void
  /** Called when user clicks Cancel. Overrides default router.back(). */
  onCancel?: () => void
  /** Gets the way to leave the form from outside it (the dialog's header), asking like Cancel does. */
  leaveRef?: Ref<RequestLeave>
}

export default function MemberForm({
  initialData: initialDataProp,
  isEditing: isEditingProp = false,
  isAdmin = false,
  privateLoaded = true,
  groupHeading = 'h2',
  onSuccess,
  onCancel,
  leaveRef
}: MemberFormProps) {
  const router = useRouter()
  const connector = useConnector()
  const { t } = useI18n()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [changed, setChanged] = useState(false)
  const [warning, setWarning] = useState<MemberSaveWarning | null>(null)
  // Set when a new member was inserted but a later step failed: the form then
  // edits that person, so saving again cannot create a duplicate.
  const [createdPerson, setCreatedPerson] = useState<Person | null>(null)
  // `updated_at` of the row after a save whose later step failed (see
  // `onUpdated`); without it, saving again would be taken as a conflict.
  const [savedUpdatedAt, setSavedUpdatedAt] = useState<string | null>(null)
  // What the form was opened with, for the whole edit: the page behind it is rendered
  // again after each write, and following it would hide what a failed step still owes.
  const [opened] = useState(initialDataProp)
  const initialData = saveBaseline(opened, createdPerson, savedUpdatedAt)
  const isEditing = isEditingProp || createdPerson !== null
  const [confirmation, setConfirmation] = useState<string | null>(null)

  // Form states (defaults resolved by a plain helper to keep this component
  // free of per-field fallback branches)
  const init = useMemo(() => getMemberFormInitialValues(opened), [opened])
  const [fullName, setFullName] = useState(init.fullName)
  const [otherNames, setOtherNames] = useState(init.otherNames)
  const [gender, setGender] = useState<Gender>(init.gender)
  const [birthYear, setBirthYear] = useState<number | ''>(init.birthYear)
  const [birthMonth, setBirthMonth] = useState<number | ''>(init.birthMonth)
  const [birthDay, setBirthDay] = useState<number | ''>(init.birthDay)

  const death = useDeathDates({
    day: init.deathDay,
    month: init.deathMonth,
    year: init.deathYear,
    lunarDay: init.deathLunarDay,
    lunarMonth: init.deathLunarMonth,
    lunarYear: init.deathLunarYear
  })
  const [isDeceased, setIsDeceased] = useState<boolean>(init.isDeceased)
  const [burialPlace, setBurialPlace] = useState(init.burialPlace)
  const [isInLaw, setIsInLaw] = useState<boolean>(init.isInLaw)

  const [birthOrder, setBirthOrder] = useState<number | ''>(init.birthOrder)
  const [generation, setGeneration] = useState<number | ''>(init.generation)

  const [updateDescendantGenerations, setUpdateDescendantGenerations] =
    useState(init.updateDescendantGenerations) // Default to true if they change it

  const generationChanged = hasGenerationChanged(
    isEditing,
    initialData,
    generation
  )

  const {
    avatarUrlRef,
    avatarFile,
    removeExistingAvatar,
    processingAvatar,
    setProcessingAvatar,
    avatarPreview,
    handleAvatarSelected,
    handleAvatarRemove
  } = useMemberAvatar(opened)

  const [note, setNote] = useState(initialData?.note || '')
  const formRef = useRef<HTMLFormElement>(null)

  // Undoes the mark on the field the last failed save was about.
  const invalid = useRef<{ control: HTMLElement; undo: () => void } | null>(
    null
  )
  const clearInvalid = () => {
    invalid.current?.undo()
    invalid.current = null
  }
  // Opens the group a field sits in and brings the field to the reader. The
  // message itself is in the bar at the bottom, always on screen.
  const showField = (field: MemberErrorField) => {
    const control = formRef.current?.querySelector<HTMLElement>(`#${field}`)
    if (!control) return
    clearInvalid()
    invalid.current = { control, undo: markInvalid(control, MEMBER_ERROR_ID) }
    const group = control.closest('details')
    if (group) group.open = true
    control.focus({ preventScroll: true })
    control.scrollIntoView({ block: 'center' })
  }

  // The browser cannot focus an invalid field inside a closed group (and then
  // refuses to submit without saying why): open the group first. `invalid`
  // does not bubble, so listen while it travels down.
  useEffect(() => {
    const form = formRef.current
    if (!form) return
    const open = (e: Event) => {
      const group = (e.target as Element).closest('details')
      if (group) group.open = true
    }
    form.addEventListener('invalid', open, true)
    return () => form.removeEventListener('invalid', open, true)
  }, [])

  // Private fields
  const [phoneNumber, setPhoneNumber] = useState(init.phoneNumber)
  const [occupation, setOccupation] = useState(init.occupation)
  const [currentResidence, setCurrentResidence] = useState(
    init.currentResidence
  )

  // Groups open with the form when they hold something; fixed for the edit, so
  // typing into a group never closes or reopens it.
  const [openAtStart] = useState(() => ({
    photo: Boolean(opened?.avatar_url),
    family: init.birthOrder !== '' || init.generation !== '' || init.isInLaw,
    more: Boolean(init.otherNames.trim() || opened?.note?.trim()),
    private:
      !privateLoaded ||
      Boolean(init.phoneNumber || init.occupation || init.currentResidence)
  }))

  const dirty = isFormDirty(
    init,
    {
      fullName,
      otherNames,
      gender,
      birthYear,
      birthMonth,
      birthDay,
      deathYear: death.deathYear,
      deathMonth: death.deathMonth,
      deathDay: death.deathDay,
      deathLunarYear: death.deathLunarYear,
      deathLunarMonth: death.deathLunarMonth,
      deathLunarDay: death.deathLunarDay,
      isDeceased,
      burialPlace,
      isInLaw,
      birthOrder,
      generation,
      note,
      phoneNumber,
      occupation,
      currentResidence
    },
    avatarFile !== null || removeExistingAvatar
  )
  // Set once a save finished, so leaving afterwards is not questioned.
  const [saved, setSaved] = useState(false)
  const [pendingLeave, setPendingLeave] = useState<{
    then: () => void
  } | null>(null)
  const guardLeave = dirty && !saved

  // Ask the browser to confirm reload / tab close while there are changes.
  useEffect(() => {
    if (!guardLeave) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [guardLeave])

  const handleSuccess = (personId: string) => {
    setSaved(true)
    finishMemberSave({ router, onSuccess }, personId)
  }
  const leave = () => (onCancel ? onCancel() : router.back())
  const requestLeave: RequestLeave = (then) => {
    if (guardLeave) setPendingLeave({ then })
    else then()
  }
  useImperativeHandle(leaveRef, () => requestLeave)

  const submit = (confirmed: boolean) => {
    clearInvalid()
    void submitMemberForm({
      confirmed,
      connector,
      shiftDescendantGenerations: async (personId, delta) => ({
        error: shiftGenerationsError(
          await shiftDescendantGenerations(connector, personId, delta),
          t
        )
      }),
      router,
      t,
      isEditing,
      initialData,
      fields: {
        fullName,
        gender,
        birthYear,
        birthMonth,
        birthDay,
        deathYear: death.deathYear,
        deathMonth: death.deathMonth,
        deathDay: death.deathDay,
        deathLunarYear: death.deathLunarYear,
        deathLunarMonth: death.deathLunarMonth,
        deathLunarDay: death.deathLunarDay,
        isDeceased,
        isInLaw,
        birthOrder,
        generation,
        otherNames,
        note,
        burialPlace
      },
      death,
      birthYear,
      birthMonth,
      birthDay,
      isDeceased,
      isInLaw,
      birthOrder,
      generation,
      otherNames,
      note,
      avatarUrl: avatarUrlRef.current,
      avatarFile,
      removeExistingAvatar,
      isAdmin,
      privateLoaded,
      privateFields: { phoneNumber, occupation, currentResidence },
      hasGenerationChanged: generationChanged,
      updateDescendantGenerations,
      setLoading,
      setError,
      onErrorField: showField,
      setWarning,
      setConfirmation,
      setChanged,
      onSuccess: handleSuccess,
      onCreated: setCreatedPerson,
      onUpdated: setSavedUpdatedAt
    })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    submit(false)
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      onInput={(e) => {
        // A date is marked on its day; the month or year may be the fix.
        const control = invalid.current?.control
        const target = e.target as Node
        if (
          control &&
          (control === target || control.closest('fieldset')?.contains(target))
        )
          clearInvalid()
      }}
      className='space-y-4 sm:space-y-6'>
      <m.div variants={formSectionVariants} initial='hidden' animate='show'>
        <Card role='none' className='*:p-5 sm:*:p-8'>
          <div className='grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6'>
            <MemberMainFields
              fullName={fullName}
              onFullNameChange={setFullName}
              gender={gender}
              onGenderChange={setGender}
              birthDay={birthDay}
              onBirthDayChange={setBirthDay}
              birthMonth={birthMonth}
              onBirthMonthChange={setBirthMonth}
              birthYear={birthYear}
              onBirthYearChange={setBirthYear}
            />

            <MemberDeathFields
              isDeceased={isDeceased}
              onDeceasedChange={(checked) => {
                setIsDeceased(checked)
                if (!checked) death.clearAll()
              }}
              deathDay={death.deathDay}
              deathMonth={death.deathMonth}
              deathYear={death.deathYear}
              deathLunarDay={death.deathLunarDay}
              deathLunarMonth={death.deathLunarMonth}
              deathLunarYear={death.deathLunarYear}
              deathLunarLeap={death.deathLunarLeap}
              onLunarLeapChange={death.setLunarLeap}
              onSolarChange={(field, value) =>
                death.setSolarField(field, toNumberOrEmpty(value))
              }
              onLunarChange={(field, value) =>
                death.setLunarField(field, toNumberOrEmpty(value))
              }
              burialPlace={burialPlace}
              onBurialPlaceChange={setBurialPlace}
            />
          </div>
        </Card>
      </m.div>

      <MemberFormGroup
        title={t('memberGroupPhoto')}
        heading={groupHeading}
        hint={t('avatar')}
        defaultOpen={openAtStart.photo}>
        <MemberAvatarUrl avatar={initialData?.avatar_url}>
          <MemberAvatarField
            avatarPreview={avatarPreview}
            gender={gender}
            fullName={fullName}
            processingAvatar={processingAvatar}
            onProcessingChange={setProcessingAvatar}
            onFileSelected={handleAvatarSelected}
            onRemove={handleAvatarRemove}
            onError={setError}
          />
        </MemberAvatarUrl>
      </MemberFormGroup>

      <MemberFormGroup
        title={t('memberGroupFamily')}
        heading={groupHeading}
        hint={t('memberGroupFamilyHint')}
        defaultOpen={openAtStart.family}>
        <MemberFamilyFields
          isInLaw={isInLaw}
          onIsInLawChange={setIsInLaw}
          birthOrder={birthOrder}
          onBirthOrderChange={setBirthOrder}
          generation={generation}
          onGenerationChange={setGeneration}
          hasGenerationChanged={generationChanged}
          updateDescendantGenerations={updateDescendantGenerations}
          onUpdateDescendantGenerationsChange={setUpdateDescendantGenerations}
        />
      </MemberFormGroup>

      <MemberFormGroup
        title={t('memberGroupMore')}
        heading={groupHeading}
        hint={t('memberGroupMoreHint')}
        defaultOpen={openAtStart.more}>
        <MemberMoreFields
          otherNames={otherNames}
          onOtherNamesChange={setOtherNames}
          note={note}
          onNoteChange={setNote}
        />
      </MemberFormGroup>

      {/* Private Information Section (Admin Only) */}
      {isAdmin && (
        <MemberPrivateFields
          isDeceased={isDeceased}
          heading={groupHeading}
          locked={!privateLoaded}
          defaultOpen={openAtStart.private}
          phoneNumber={phoneNumber}
          onPhoneNumberChange={setPhoneNumber}
          occupation={occupation}
          onOccupationChange={setOccupation}
          currentResidence={currentResidence}
          onCurrentResidenceChange={setCurrentResidence}
        />
      )}

      <MemberFormFooter
        error={error}
        onReload={changed ? () => window.location.reload() : undefined}
        warning={warning?.message ?? null}
        onContinue={() => {
          if (!warning) return
          setWarning(null)
          handleSuccess(warning.personId)
        }}
        confirmation={confirmation}
        onConfirm={() => submit(true)}
        loading={loading}
        processingAvatar={processingAvatar}
        isEditing={isEditing}
        onCancel={() => requestLeave(leave)}
      />
      {pendingLeave && (
        <DiscardChangesDialog
          onKeepEditing={() => setPendingLeave(null)}
          onDiscard={() => {
            setPendingLeave(null)
            setSaved(true)
            pendingLeave.then()
          }}
        />
      )}
    </form>
  )
}
