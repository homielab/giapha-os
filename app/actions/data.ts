'use server'

import { revalidatePath } from 'next/cache'

import { ConnectorError } from '@/connectors'
import { getConnector } from '@/connectors/cloud/serverConnector'
import { getIsAdmin } from '@/connectors/cloud/serverSession'
import type { TranslationKey } from '@/lib/i18n/messages'
import { getServerTranslations } from '@/lib/i18n/server'
import {
  appendImport,
  exportBackup,
  LegacyRestoreError,
  restoreBackup,
  type RestoreOutcome
} from '@/services/backup'
import {
  validateImportPayload,
  type BackupPayload,
  type ImportPayload
} from '@/utils/backupPayload'

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

const isMissingProcedure = (error: unknown) =>
  error instanceof ConnectorError && error.code === 'missing_procedure'

// ─── Export ───────────────────────────────────────────────────────────────────

export async function exportData(
  exportRootId?: string
): Promise<BackupPayload | { error: string }> {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) {
    return { error: t('dataAccessDenied') }
  }

  try {
    const { gateway } = await getConnector()
    return await exportBackup(gateway, exportRootId)
  } catch (error: unknown) {
    return { error: t('loadDataError', { error: messageOf(error) }) }
  }
}

// ─── Import ───────────────────────────────────────────────────────────────────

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

/**
 * Restores a backup: replaces all members, relationships, private details and
 * custom events, in one transaction, so a failure leaves the current data
 * untouched. A database older than the app is restored step by step instead.
 */
export async function importData(importPayload: ImportPayload) {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) {
    return { error: t('dataAccessDenied') }
  }

  const validationError = validateImportPayload(importPayload, t)
  if (validationError) return { error: validationError }

  let outcome: RestoreOutcome
  try {
    outcome = await restoreBackup(await getConnector(), importPayload)
  } catch (error: unknown) {
    if (error instanceof LegacyRestoreError) {
      const failed = t(LEGACY_ERRORS[error.step][error.table], {
        chunk: error.chunk,
        error: error.message
      })
      return { error: `${failed} ${t('restoreUpgradeDatabase')}` }
    }
    return { error: t('restoreTransactionError', { error: messageOf(error) }) }
  }

  // Halls and settings a data source restores apart from the tree: a failure
  // there leaves the restored tree in place and is reported as a warning.
  const warning =
    [
      outcome.legacy && t('restoreUpgradeDatabase'),
      !outcome.extrasRestored && t('backupExtrasNotRestored')
    ]
      .filter(Boolean)
      .join(' ') || undefined

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/members')
  revalidatePath('/dashboard/data')
  revalidatePath('/dashboard/hall')
  revalidatePath('/dashboard/family')

  return { success: true, imported: outcome.imported, warning }
}

/**
 * Adds an import file (JSON backup, GEDCOM or CSV) to the current tree: every
 * member and event gets a new id, then the rows are inserted in one
 * transaction. Nothing existing is deleted or changed; people in both the file
 * and the tree end up twice, for the duplicate scan and merge to handle.
 */
export async function appendImportData(importPayload: ImportPayload) {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  if (!isAdmin) {
    return { error: t('dataAccessDenied') }
  }

  const validationError = validateImportPayload(importPayload, t)
  if (validationError) return { error: validationError }

  try {
    const imported = await appendImport(await getConnector(), importPayload)

    revalidatePath('/dashboard')
    revalidatePath('/dashboard/members')
    revalidatePath('/dashboard/data')

    return { success: true, imported }
  } catch (error: unknown) {
    return {
      error: isMissingProcedure(error)
        ? t('appendImportUpgradeDatabase')
        : t('appendImportError', { error: messageOf(error) })
    }
  }
}
