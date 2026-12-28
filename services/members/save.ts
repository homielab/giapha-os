import type { Connector } from '@/connectors'
import { IMAGE_EXTENSIONS, readImageType } from '@/core/gallery/imageUpload'
import { getAvatarStoragePath } from '@/core/members/avatar'
import { Person } from '@/core/types'
import { personsRepository, privateDetailsRepository } from '@/repositories'
import {
  buildPersonData,
  MemberFormFields,
  slugify
} from '@/utils/memberFormHelpers'
import { PersonChangedError, PersonNotUpdatedError } from '@/utils/writeErrors'

import { errorMessage, InvalidAvatarError, LaterStepError } from './errors'

type Persons = ReturnType<typeof personsRepository>

export interface SaveMemberOptions {
  isEditing: boolean
  initialData?: Person
  fields: MemberFormFields
  /** Normalized death-date values after solar/lunar reconciliation. */
  deathValues: {
    day: number | ''
    month: number | ''
    year: number | ''
    lunarDay: number | ''
    lunarMonth: number | ''
    lunarYear: number | ''
  }
  /** Avatar path scratch value maintained by the form (submit-only data). */
  avatarUrl: string
  avatarFile: File | null
  removeExistingAvatar: boolean
  isAdmin: boolean
  /**
   * False when the private details could not be read for this form: they are
   * then left exactly as stored (no upsert, and above all no delete).
   * Defaults to true.
   */
  privateLoaded?: boolean
  privateFields: {
    phoneNumber: string
    occupation: string
    currentResidence: string
  }
  hasGenerationChanged: boolean
  updateDescendantGenerations: boolean
  /**
   * Shifts the generation of everyone below the member by `delta`; its `error`
   * is returned as `generationUpdateError`.
   */
  shiftDescendantGenerations: (
    personId: string,
    delta: number
  ) => Promise<{ error?: string }>
}

export interface SaveMemberResult {
  /** The saved person's ID (undefined when the insert returned none). */
  personId: string | undefined
  /**
   * Set when the member was saved but shifting the descendants' generations
   * failed; the form shows it as a warning instead of a success.
   */
  generationUpdateError: string | null
  /**
   * Only for a newly created member: messages of the steps after the insert
   * (avatar upload, private details) that failed. The person already exists,
   * so the form must switch to editing it instead of creating it again.
   */
  warnings: string[]
  /** The row just inserted (set only when this call created the member). */
  createdPerson?: Person
  /** `updated_at` of the person row after this save (edit or create). */
  savedUpdatedAt?: string
}

/**
 * An update that changed no row: read the person back to tell a refusal (not
 * readable, or readable with the same `updated_at`) from a concurrent edit
 * (readable with another `updated_at`). Returns the error to throw; a failed
 * read rejects.
 */
async function explainRefusedUpdate(
  persons: Persons,
  personId: string,
  expectedUpdatedAt: string | undefined
): Promise<Error> {
  const data = await persons.get(personId, ['id', 'updated_at'])
  if (!data || !expectedUpdatedAt || data.updated_at === expectedUpdatedAt) {
    return new PersonNotUpdatedError()
  }
  return new PersonChangedError()
}

// Persists the person row, avatar file, private details and descendant
// generation deltas. Throws on blocking errors; a failed generation update is
// returned instead because the member itself is already saved.
export async function saveMember(
  connector: Pick<Connector, 'gateway' | 'files'>,
  options: SaveMemberOptions
): Promise<SaveMemberResult> {
  const persons = personsRepository(connector.gateway)
  const privateDetails = privateDetailsRepository(connector.gateway)
  const {
    isEditing,
    initialData,
    fields,
    deathValues,
    avatarUrl,
    avatarFile,
    removeExistingAvatar,
    isAdmin,
    privateLoaded = true,
    privateFields,
    hasGenerationChanged,
    updateDescendantGenerations,
    shiftDescendantGenerations
  } = options

  let currentAvatarUrl = avatarUrl
  const fullFields: MemberFormFields = {
    ...fields,
    deathYear: deathValues.year,
    deathMonth: deathValues.month,
    deathDay: deathValues.day,
    deathLunarYear: deathValues.lunarYear,
    deathLunarMonth: deathValues.lunarMonth,
    deathLunarDay: deathValues.lunarDay
  }

  // Check the avatar's content before saving anything, and store it under the
  // extension of its real type rather than the one in the file name.
  const avatarType = avatarFile ? await readImageType(avatarFile) : null
  if (avatarFile && !avatarType) throw new InvalidAvatarError()

  let currentPersonId = initialData?.id
  let createdPerson: Person | undefined
  let savedUpdatedAt: string | undefined
  const warnings: string[] = []
  // After the insert, a failing step is reported instead of thrown: throwing
  // would leave the form in "create" mode and a second save would add the
  // same person again.
  const isNew = !isEditing || !currentPersonId
  const fail = (err: unknown) => {
    if (!isNew) throw new LaterStepError(err, savedUpdatedAt)
    warnings.push(errorMessage(err))
  }

  const personData = buildPersonData(
    fullFields,
    currentAvatarUrl || null,
    Boolean(initialData?.burial_place)
  )
  // For a new member, we must insert first to get the ID for the avatar filename
  if (!isEditing || !currentPersonId) {
    const stored = await persons.create(personData, [
      'id',
      'created_at',
      'updated_at'
    ])
    if (stored) {
      currentPersonId = stored.id
      createdPerson = { ...personData, ...stored }
      savedUpdatedAt = stored.updated_at
    }
  } else {
    // Update existing member info first. The update only matches while the
    // row still has the `updated_at` the form was loaded with, so a change
    // saved by someone else in the meantime is never overwritten.
    // A refused update changes no row and raises no error.
    const updated = await persons.update(currentPersonId, personData, {
      expected: initialData?.updated_at
        ? { updated_at: initialData.updated_at }
        : {},
      returning: ['id', 'updated_at']
    })
    if (!updated) {
      throw await explainRefusedUpdate(
        persons,
        currentPersonId,
        initialData?.updated_at
      )
    }
    savedUpdatedAt = updated.updated_at
  }

  // 2. Handle Avatar Upload if a new file is selected (now we have currentPersonId)
  if (avatarFile && avatarType && currentPersonId) {
    try {
      const fileExt = IMAGE_EXTENSIONS[avatarType]
      const slugName = slugify(fields.fullName)
      const fileName = `${currentPersonId}_${slugName}.${fileExt}`
      const filePath = `${fileName}`

      await connector.files.upload('avatars', filePath, avatarFile, {
        contentType: avatarType
      })

      currentAvatarUrl = filePath

      // Update the person with the final avatar URL
      const withAvatar = await persons.update(
        currentPersonId,
        { avatar_url: currentAvatarUrl },
        { returning: ['id', 'updated_at'] }
      )
      if (!withAvatar) throw new PersonNotUpdatedError()
      savedUpdatedAt = withAvatar.updated_at
    } catch (err) {
      fail(err)
    }
  }

  // Delete the previous photo from storage only after a successful save
  if (removeExistingAvatar && initialData?.avatar_url) {
    const filePath = getAvatarStoragePath(initialData.avatar_url)
    const replacedSameFile = filePath && filePath === currentAvatarUrl
    if (filePath && !replacedSameFile) {
      try {
        await connector.files.remove('avatars', [filePath])
      } catch (removeError) {
        console.error('Error removing avatar from storage:', removeError)
      }
    }
  }

  // 3. Upsert private data (only if admin and currentPersonId exists)
  if (isAdmin && privateLoaded && currentPersonId) {
    const normalizedData = {
      person_id: currentPersonId,
      phone_number: privateFields.phoneNumber?.trim() || null,
      occupation: privateFields.occupation?.trim() || null,
      current_residence: privateFields.currentResidence?.trim() || null
    }

    const hasData =
      normalizedData.phone_number ||
      normalizedData.occupation ||
      normalizedData.current_residence

    try {
      if (hasData) await privateDetails.save(normalizedData)
      else await privateDetails.remove(currentPersonId)
    } catch (err) {
      fail(err)
    }
  }

  // 4. Update descendants' generations if checked and changed
  let generationUpdateError: string | null = null
  if (hasGenerationChanged && updateDescendantGenerations && currentPersonId) {
    const delta = Number(fields.generation) - (initialData?.generation || 0)
    if (delta !== 0) {
      try {
        const res = await shiftDescendantGenerations(currentPersonId, delta)
        if (res.error) generationUpdateError = res.error
      } catch (err) {
        generationUpdateError = (err as Error)?.message || String(err)
      }
    }
  }

  return {
    personId: currentPersonId,
    generationUpdateError,
    warnings,
    savedUpdatedAt,
    // The avatar update moves updated_at; keep the new row in step so that a
    // second save is not mistaken for someone else's change.
    createdPerson: createdPerson && {
      ...createdPerson,
      updated_at: savedUpdatedAt ?? createdPerson.updated_at
    }
  }
}
