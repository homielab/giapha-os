'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { ConnectorError } from '@/connectors'
import { getServerTranslations } from '@/lib/i18n/server'
import { personsRepository, relationshipsRepository } from '@/repositories'
import { applyGenerationUpdates, deleteMember } from '@/services/members'
import {
  buildDescendantGenerationUpdates,
  collectDescendants
} from '@/utils/generationUpdates'
import { MEMBER_HAS_RELATIONSHIPS } from '@/utils/supabase/databaseRules'
import { getConnector } from '@/utils/supabase/gateway'
import { getProfile, getUser } from '@/utils/supabase/queries'
import { isUuid } from '@/utils/uuid'
import { PersonNotDeletedError } from '@/utils/writeErrors'

export async function deleteMemberProfile(memberId: string) {
  const [user, { t }] = await Promise.all([getUser(), getServerTranslations()])

  if (!user) {
    return { error: t('memberDeleteAccessDenied') }
  }

  if (!isUuid(memberId)) {
    return { error: t('invalidProfile') }
  }

  const [profile, connector] = await Promise.all([getProfile(), getConnector()])

  if (
    !profile?.is_active ||
    (profile.role !== 'admin' && profile.role !== 'editor')
  ) {
    return {
      error: t('memberDeleteAccessDenied')
    }
  }

  // 2. Check for existing relationships
  let hasRelationships: boolean
  try {
    hasRelationships = await relationshipsRepository(
      connector.gateway
    ).existsFor(memberId)
  } catch (relationshipError) {
    console.error('Error checking relationships:', relationshipError)
    return { error: t('relationshipCheckError') }
  }

  if (hasRelationships) {
    return {
      error: t('memberHasRelationships')
    }
  }

  // 3. Delete the member row, then its avatar file
  try {
    await deleteMember(connector, memberId)
  } catch (err) {
    if (err instanceof PersonNotDeletedError) {
      return { error: t('memberDeleteAccessDenied') }
    }
    // The database refuses it too: a relationship added since the check.
    if (
      err instanceof ConnectorError &&
      err.rule === MEMBER_HAS_RELATIONSHIPS
    ) {
      return { error: t('memberHasRelationships') }
    }
    console.error('Error deleting person:', err)
    return { error: t('memberDeleteError') }
  }

  // 4. Revalidate and redirect
  revalidatePath('/dashboard/members')
  redirect('/dashboard/members')
}

export async function updateDescendantGenerationsAction(
  personId: string,
  generationDelta: number
) {
  const [user, { t }] = await Promise.all([getUser(), getServerTranslations()])

  if (!user) {
    return { error: t('memberEditAccessDenied') }
  }

  if (!isUuid(personId)) {
    return { error: t('invalidProfile') }
  }

  if (
    generationDelta === 0 ||
    !Number.isInteger(generationDelta) ||
    Math.abs(generationDelta) > 100
  ) {
    return generationDelta === 0
      ? { success: true }
      : { error: t('invalidGenerationDelta') }
  }

  const [profile, connector] = await Promise.all([getProfile(), getConnector()])

  if (
    !profile?.is_active ||
    (profile.role !== 'admin' && profile.role !== 'editor')
  ) {
    return {
      error: t('memberEditAccessDenied')
    }
  }

  // 1. Fetch all parent-child relationships
  let relationships: { person_a: string; person_b: string }[]
  try {
    relationships = await relationshipsRepository(
      connector.gateway
    ).listParentChild(['person_a', 'person_b'])
  } catch (relError) {
    console.error('Error fetching relationships:', relError)
    return { error: t('relationshipsFetchError') }
  }

  // 2. Find all descendants
  const descendantIds = collectDescendants(relationships, personId)
  if (descendantIds.length === 0) return { success: true }

  // 3. Fetch current generations of descendants
  let persons: { id: string; generation: number | null }[]
  try {
    persons = await personsRepository(connector.gateway).listByIds(
      descendantIds,
      ['id', 'generation']
    )
  } catch (personsError) {
    console.error('Error fetching persons:', personsError)
    return { error: t('generationsFetchError') }
  }

  // 4. Save all new generations at once, in one transaction.
  const result = await applyGenerationUpdates(
    connector,
    buildDescendantGenerationUpdates(persons, generationDelta)
  )

  if (!result.ok) {
    console.error('Error updating descendant generations:', result.error)
    return {
      error: result.legacy
        ? `${t('descendantGenerationUpdateError')} ${t('generationUpgradeDatabase')}`
        : t('generationTransactionError', { error: result.error })
    }
  }

  if (result.legacy) {
    return { success: true, warning: t('generationUpgradeDatabase') }
  }

  return { success: true }
}
