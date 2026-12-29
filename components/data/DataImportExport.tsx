'use client'

import { DownloadIcon, UploadIcon } from '@homielab/vui-react/icons'
import { AnimatePresence, m } from 'framer-motion'
import Link from 'next/link'
import { useRef, useState } from 'react'

import { displayDay } from '@/components/data/BackupNotice'
import { DataCard } from '@/components/data/DataTool'
import ExportActions, {
  type ExportFormat
} from '@/components/data/ExportActions'
import ImportConfirmModal from '@/components/data/ImportConfirmModal'
import ImportStatusMessage from '@/components/data/ImportStatusMessage'
import {
  openBackupArchive,
  type BackupArchive
} from '@/core/backup/backupArchive'
import { CsvParseError, CsvZipInvalidError } from '@/core/backup/csvErrors'
import { ZipFormatError } from '@/core/backup/zipArchive'
import type { GedcomImportStats } from '@/core/gedcom'
import { needsLineageOrder } from '@/core/gedcom/lineageHint'
import { useAllPersons } from '@/hooks/useAllPersons'
import { noteBackup, useBackupLog } from '@/lib/app/backupLog'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  appendImport,
  buildBackupArchive,
  exportBackup,
  restoreBackup,
  restorePhotos
} from '@/services/backup'
import type { ImportMode } from '@/utils/appendImport'
import {
  validateImportPayload,
  type ImportPayload
} from '@/utils/backupPayload'
import {
  BackupParseError,
  readRestoreFile,
  summarizeBackup,
  type BackupSummary,
  type RestoreWarning
} from '@/utils/backupSummary'
import {
  appendFailureMessage,
  exportFailureMessage,
  restoreFailureMessage,
  restoreWarningMessage
} from '@/utils/dataMessages'
import { formatIsoDay } from '@/utils/dateHelpers'
import { requestDuplicateScan } from '@/utils/duplicateScanTrigger'
import { memberSearchCache } from '@/utils/memberSearchCache'
import { saveFile } from '@/utils/saveFile'

const CSV_PROBLEM_MESSAGES = {
  tooFewFields: 'csvTooFewFields',
  tooManyFields: 'csvTooManyFields',
  brokenQuotes: 'csvBrokenQuotes'
} as const

/** Largest restore file without photos: all of it goes to the database in one request. */
const MAX_RESTORE_FILE_BYTES = 25 * 1024 * 1024
/** File names listed in a message before "and N more". */
const LISTED_FILES = 10

/** What the restore sends as one request: the tree. The photos follow one by one. */
const treeOf = (payload: ImportPayload) => ({
  version: payload.version,
  persons: payload.persons,
  relationships: payload.relationships,
  person_details_private: payload.person_details_private,
  custom_events: payload.custom_events,
  gallery_item_persons: payload.gallery_item_persons,
  // Only a full restore reads these two.
  ancestral_halls: payload.ancestral_halls,
  family_settings: payload.family_settings
})

export default function DataImportExport() {
  const { t, locale } = useI18n()
  const connector = useConnector()
  const { session, backupReminder } = useAppConfig()
  const { lastBackup } = useBackupLog()
  // Photos read (backup) or restored so far.
  const [photoProgress, setPhotoProgress] = useState<{
    done: number
    total: number
  } | null>(null)
  // Photos the last backup with photos could not read; stays until the next export.
  const [exportWarning, setExportWarning] = useState<string | null>(null)
  const listFiles = (names: string[]) =>
    names.length > LISTED_FILES
      ? `${names.slice(0, LISTED_FILES).join(', ')} ${t('photosListMore', {
          count: names.length - LISTED_FILES
        })}`
      : names.join(', ')
  const [isExporting, setIsExporting] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error'
    message: string | undefined
    /** Set after adding a file to the tree: offer the duplicate scan. */
    appended?: boolean
    /** Set after a GEDCOM without generations or in-law marks: point to the tool for them. */
    lineageHint?: boolean
  } | null>(null)
  // Replace the whole tree (restore) or add the file to it; chosen per file.
  const [importMode, setImportMode] = useState<ImportMode>('replace')
  const [showConfirm, setShowConfirm] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [parsedBackup, setParsedBackup] = useState<{
    payload: ImportPayload
    summary: BackupSummary
    warning?: RestoreWarning
    truncated?: number
    gedcom?: GedcomImportStats
    /** The backup with photos the payload was read from. */
    archive?: BackupArchive
  } | null>(null)
  const [isReadingFile, setIsReadingFile] = useState(false)
  // GEDCOM names: surname first (Vietnamese order) or as the file writes them.
  const [surnameFirst, setSurnameFirst] = useState(true)
  const [exportError, setExportError] = useState<string | null>(null)

  const {
    persons,
    error: personsError,
    reload: reloadPersons
  } = useAllPersons()
  const [exportRootId, setExportRootId] = useState<string | null>(null)

  const handleExport = async (
    format: ExportFormat,
    rootId: string | null = exportRootId
  ) => {
    try {
      setIsExporting(true)
      if (format === 'zip') setExportWarning(null)
      const rootParam = rootId || undefined
      let data: Awaited<ReturnType<typeof exportBackup>>
      try {
        data = await exportBackup(connector.gateway, rootParam)
      } catch (error: unknown) {
        setExportError(exportFailureMessage(error, t))
        setTimeout(() => setExportError(null), 5000)
        return
      }

      if (format === 'zip') {
        // The photos are read one request each.
        const built = await buildBackupArchive(
          connector.files,
          data,
          (done, total) => setPhotoProgress({ done, total })
        )
        const saved = await saveFile(
          built.archive,
          `giapha-backup-${formatIsoDay()}.zip`
        )
        // The whole tree with its photos, saved: what the backup reminder waits for.
        if (saved && !rootParam) noteBackup()
        if (built.missing.length > 0) {
          setExportWarning(
            t('backupPhotosMissing', {
              count: built.missing.length,
              files: listFiles(built.missing)
            })
          )
        }
        return
      }

      if (format === 'csv') {
        const { exportToCsvZip } = await import('@/core/backup/csv')
        await saveFile(
          await exportToCsvZip(data),
          `giapha-export-${formatIsoDay()}.zip`
        )
        return
      }

      let content = ''
      let type = ''
      let extension = ''

      if (format === 'json') {
        content = JSON.stringify(data, null, 2)
        type = 'application/json'
        extension = 'json'
      } else {
        const { exportToGedcom } = await import('@/core/gedcom')
        content = exportToGedcom(data)
        type = 'text/plain'
        extension = 'ged'
      }

      await saveFile(
        new Blob([content], { type }),
        `giapha-export-${formatIsoDay()}.${extension}`
      )
    } catch (error: unknown) {
      setExportError(
        error instanceof Error ? error.message : t('downloadFailed')
      )
      setTimeout(() => setExportError(null), 5000)
    } finally {
      setIsExporting(false)
      setPhotoProgress(null)
    }
  }

  const resetFile = () => {
    setShowConfirm(false)
    setImportMode('replace')
    setSelectedFile(null)
    setParsedBackup(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fail = (message: string) => {
      setImportStatus({ type: 'error', message })
      resetFile()
    }

    const fileName = file.name.toLowerCase()
    if (fileName.endsWith('.csv')) return fail(t('csvRestoreZipOnly'))
    if (
      !fileName.endsWith('.json') &&
      !fileName.endsWith('.ged') &&
      !fileName.endsWith('.zip')
    ) {
      return fail(t('invalidRestoreFile'))
    }

    // Read the file now, so a broken one is reported before the destructive
    // confirmation and the confirmation can say what the file holds.
    setImportStatus(null)
    setIsReadingFile(true)
    // Set when the ZIP could not be read as a backup with photos.
    let zipProblem = false
    try {
      // A backup with photos is read entry by entry, so it may be any size; of it only
      // the tree is sent in one request.
      let archive: BackupArchive | null = null
      if (fileName.endsWith('.zip')) {
        try {
          archive = await openBackupArchive(file)
        } catch (error: unknown) {
          if (!(error instanceof ZipFormatError)) throw error
          zipProblem = true
        }
      }
      if (!archive && file.size > MAX_RESTORE_FILE_BYTES) {
        return fail(t(zipProblem ? 'backupZipUnreadable' : 'fileTooLarge'))
      }
      const { payload, warning, truncated, gedcom } = archive
        ? {
            payload: archive.payload as ImportPayload,
            warning: undefined,
            truncated: undefined,
            gedcom: undefined
          }
        : await readRestoreFile(file, {
            surnameFirst,
            unnamedName: t('gedcomUnnamedPerson')
          })
      const summary = summarizeBackup(payload)
      if (!summary) return fail(t('invalidBackupFile'))
      const invalid = validateImportPayload(payload, t)
      if (invalid) return fail(invalid)
      setSelectedFile(file)
      setParsedBackup({
        payload,
        summary,
        warning,
        truncated,
        gedcom,
        archive: archive ?? undefined
      })
      setShowConfirm(true)
    } catch (error: unknown) {
      fail(
        zipProblem
          ? t('backupZipUnreadable')
          : error instanceof BackupParseError
            ? t('restoreFileUnreadable')
            : error instanceof CsvZipInvalidError
              ? t('csvZipInvalid')
              : error instanceof CsvParseError
                ? t('csvParseError', {
                    file: error.file,
                    line: error.line,
                    problem: t(CSV_PROBLEM_MESSAGES[error.problem])
                  })
                : error instanceof Error && error.message
                  ? error.message
                  : t('restoreFailed')
      )
    } finally {
      setIsReadingFile(false)
    }
  }

  // Reads the chosen GEDCOM again with the other name order.
  const handleSurnameFirstChange = async (value: boolean) => {
    if (!selectedFile || !parsedBackup) return
    setSurnameFirst(value)
    setIsReadingFile(true)
    try {
      const { payload } = await readRestoreFile(selectedFile, {
        surnameFirst: value,
        unnamedName: t('gedcomUnnamedPerson')
      })
      setParsedBackup({ ...parsedBackup, payload })
    } catch {
      setImportStatus({ type: 'error', message: t('restoreFileUnreadable') })
      resetFile()
    } finally {
      setIsReadingFile(false)
    }
  }

  const handleConfirmImport = async () => {
    if (!selectedFile || !parsedBackup) return

    try {
      setIsImporting(true)
      setImportStatus(null)

      const payload = parsedBackup.payload
      const append = importMode === 'append'

      // Checked again: the GEDCOM name order may have changed the payload since it was read.
      const invalid = validateImportPayload(payload, t)
      if (invalid) {
        setImportStatus({ type: 'error', message: invalid })
        resetFile()
        return
      }

      // One transaction in the data source, which also checks who may restore.
      let result: {
        imported: { persons: number; relationships: number }
        warning?: string
      }
      try {
        if (append) {
          result = { imported: await appendImport(connector, treeOf(payload)) }
        } else {
          const outcome = await restoreBackup(connector, treeOf(payload))
          result = {
            imported: outcome.imported,
            warning: restoreWarningMessage(outcome, t)
          }
        }
      } catch (error: unknown) {
        setImportStatus({
          type: 'error',
          message: (append ? appendFailureMessage : restoreFailureMessage)(
            error,
            t
          )
        })
        resetFile()
        return
      }

      memberSearchCache.clear()
      // The tree is written: the branch picker lists the new people, whatever happens to
      // the photos. A replace gave everyone away, so no branch is chosen any more and
      // nobody can be picked until the new people are read; an add keeps every id.
      reloadPersons(!append)
      if (!append) setExportRootId(null)

      // The tree is in place: now the photos, one request each. A photo that fails is
      // listed and never undoes the restore.
      const photoLines: string[] = []
      if (!append && parsedBackup.archive) {
        const report = await restorePhotos(
          connector,
          parsedBackup.archive,
          payload,
          {
            createdBy: session.userId,
            onProgress: (done, total) => setPhotoProgress({ done, total })
          }
        )
        photoLines.push(
          t('restorePhotosDone', {
            avatars: report.avatars,
            gallery: report.gallery
          })
        )
        if (report.missing.length > 0) {
          photoLines.push(
            t('restorePhotosMissing', {
              count: report.missing.length,
              files: listFiles(report.missing)
            })
          )
        }
        if (report.failed.length > 0) {
          photoLines.push(
            t('restorePhotosFailed', {
              count: report.failed.length,
              files: listFiles(
                report.failed.map(({ file, error }) => `${file} (${error})`)
              )
            })
          )
        }
      }
      // A file from another program: nothing is worked out here, only where to do it.
      const lineageHint =
        parsedBackup.gedcom !== undefined && needsLineageOrder(payload)
      const counts = {
        persons: result.imported?.persons || 0,
        relationships: result.imported?.relationships || 0
      }
      setImportStatus({
        type: 'success',
        message: [
          [
            t(append ? 'appendSuccess' : 'restoreSuccess', counts),
            result.warning
          ]
            .filter(Boolean)
            .join(' '),
          ...photoLines,
          ...(lineageHint ? [t('importLineageHint')] : [])
        ].join('\n'),
        appended: append,
        lineageHint
      })
      resetFile()
    } catch (error: unknown) {
      setImportStatus({
        type: 'error',
        message: error instanceof Error ? error.message : t('restoreFailed')
      })
      resetFile()
    } finally {
      setIsImporting(false)
      setPhotoProgress(null)
    }
  }

  return (
    <div className='space-y-6'>
      <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
        <DataCard
          icon={DownloadIcon}
          title={t('backupData')}
          description={t('backupDataDescription')}
          details={[
            t('backupDetailFull'),
            t('backupDetailNoPhotos'),
            t('backupDetailBranch'),
            t('backupDetailIncense')
          ]}>
          <ExportActions
            isExporting={isExporting}
            onExport={(format) => handleExport(format)}
            persons={persons}
            personsError={personsError}
            rootId={exportRootId}
            onRootChange={setExportRootId}
          />
          {backupReminder && (
            <p className='mt-2 text-sm text-ink-muted'>
              {lastBackup
                ? t('lastBackupOnDevice', { date: displayDay(lastBackup) })
                : t('lastBackupNone')}
            </p>
          )}

          {isExporting && photoProgress && photoProgress.total > 0 ? (
            <p role='status' className='mt-3 text-sm text-ink-muted'>
              {t('backupPhotosProgress', photoProgress)}
            </p>
          ) : null}
          {exportWarning ? (
            <div role='alert' className='vui-alert mt-4' data-tone='accent'>
              <p className='vui-alert-text text-sm'>{exportWarning}</p>
            </div>
          ) : null}

          <AnimatePresence>
            {exportError && (
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className='mt-4'>
                <div role='alert' className='vui-alert' data-tone='danger'>
                  <p className='vui-alert-text text-sm'>{exportError}</p>
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </DataCard>

        <DataCard
          icon={UploadIcon}
          title={t('restoreData')}
          description={t('restoreDataDescription')}
          details={[t('restoreDetailFiles'), t('restoreDetailModes')]}>
          <input
            type='file'
            accept='.json,.ged,.zip,.csv'
            className='hidden'
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          <button
            type='button'
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting || isReadingFile}
            className='vui-btn w-full'
            data-variant='secondary'>
            {isImporting || isReadingFile
              ? t('processingData')
              : t('chooseRestoreFile')}
          </button>
        </DataCard>
      </div>

      {showConfirm && parsedBackup && (
        <ImportConfirmModal
          fileName={selectedFile?.name || ''}
          summary={parsedBackup.summary}
          mode={importMode}
          onModeChange={setImportMode}
          warning={parsedBackup.warning}
          truncated={parsedBackup.truncated}
          gedcom={parsedBackup.gedcom}
          surnameFirst={surnameFirst}
          onSurnameFirstChange={handleSurnameFirstChange}
          isReadingFile={isReadingFile}
          photos={parsedBackup.archive?.photoCount}
          progress={
            isImporting && photoProgress && photoProgress.total > 0
              ? t('restorePhotosProgress', photoProgress)
              : null
          }
          locale={locale}
          isImporting={isImporting}
          isDownloading={isExporting}
          downloadError={exportError}
          onDownloadBackup={() => handleExport('json', null)}
          onCancel={resetFile}
          onConfirm={handleConfirmImport}
        />
      )}

      <ImportStatusMessage
        status={importStatus}
        action={
          importStatus?.appended || importStatus?.lineageHint ? (
            <>
              {importStatus.lineageHint && (
                <Link
                  href='/dashboard/lineage'
                  className='vui-btn'
                  data-variant='secondary'
                  data-size='sm'>
                  {t('lineageOrder')}
                </Link>
              )}
              {importStatus.appended && (
                <button
                  type='button'
                  onClick={() => requestDuplicateScan()}
                  className='vui-btn'
                  data-variant='secondary'
                  data-size='sm'>
                  {t('scanDuplicatesNow')}
                </button>
              )}
            </>
          ) : null
        }
      />
    </div>
  )
}
