import { ConnectorError } from '@/connectors'
import type { TranslationKey, TranslationValues } from '@/lib/i18n/messages'
import { LegacyRestoreError, type RestoreOutcome } from '@/services/backup'

type Translate = (key: TranslationKey, values?: TranslationValues) => string

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

const isMissingProcedure = (error: unknown) =>
  error instanceof ConnectorError && error.code === 'missing_procedure'

// What the restore of a database without the procedure failed at.
const LEGACY_ERRORS: Record<
  LegacyRestoreError['step'],
  Record<LegacyRestoreError['table'], TranslationKey>
> = {
  delete: {
    custom_events: 'deleteEventsError',
    relationships: 'deleteRelationshipsError',
    person_details_private: 'deletePrivateDetailsError',
    persons: 'deletePersonsError'
  },
  insert: {
    custom_events: 'importEventsError',
    relationships: 'importRelationshipsError',
    person_details_private: 'importPrivateDetailsError',
    persons: 'importPersonsError'
  }
}

/** What the data page says when the backup file could not be built. */
export function exportFailureMessage(error: unknown, t: Translate): string {
  return t('loadDataError', { error: messageOf(error) })
}

/** What the data page says about a restore that was rejected or stopped half-way. */
export function restoreFailureMessage(error: unknown, t: Translate): string {
  if (error instanceof LegacyRestoreError) {
    const failed = t(LEGACY_ERRORS[error.step][error.table], {
      chunk: error.chunk,
      error: error.message
    })
    return `${failed} ${t('restoreUpgradeDatabase')}`
  }
  return t('restoreTransactionError', { error: messageOf(error) })
}

/**
 * What to add to "restored": the database is older than the app, or the halls and settings
 * of the file were not restored with the tree. Nothing to add: `undefined`.
 */
export function restoreWarningMessage(
  outcome: Pick<RestoreOutcome, 'legacy' | 'extrasRestored'>,
  t: Translate
): string | undefined {
  return (
    [
      outcome.legacy && t('restoreUpgradeDatabase'),
      !outcome.extrasRestored && t('backupExtrasNotRestored')
    ]
      .filter(Boolean)
      .join(' ') || undefined
  )
}

/** What the data page says when a file could not be added to the tree. */
export function appendFailureMessage(error: unknown, t: Translate): string {
  return isMissingProcedure(error)
    ? t('appendImportUpgradeDatabase')
    : t('appendImportError', { error: messageOf(error) })
}

/**
 * What the merge dialog says when two members could not be merged. Only the data source's
 * own refusal is quoted; anything else (no connection) gets the general sentence.
 */
export function mergeFailureMessage(error: unknown, t: Translate): string {
  if (isMissingProcedure(error)) return t('mergeUpgradeDatabase')
  return error instanceof ConnectorError
    ? t('mergeFailed', { error: error.message })
    : t('mergeFailedGeneric')
}
