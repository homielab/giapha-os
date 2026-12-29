'use client'

import {
  DownloadIcon,
  TriangleAlertIcon,
  UserPlusIcon
} from '@homielab/vui-react/icons'
import { AnimatePresence, m } from 'framer-motion'
import { useId } from 'react'

import type { GedcomImportStats } from '@/core/gedcom'
import { useModalA11y } from '@/hooks/useModalA11y'
import type { Locale } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'
import type { ImportMode } from '@/utils/appendImport'
import {
  formatExportedAt,
  type BackupSummary,
  type RestoreWarning
} from '@/utils/backupSummary'

interface ImportConfirmModalProps {
  fileName: string
  summary: BackupSummary
  /** Replace the whole tree (default) or add the file to it. */
  mode?: ImportMode
  onModeChange?: (mode: ImportMode) => void
  warning?: RestoreWarning
  /** Values of the file cut to the length limits. */
  truncated?: number
  /** Notes and sources of a GEDCOM file the import cannot keep. */
  gedcom?: GedcomImportStats
  /** GEDCOM only: names read surname first (Vietnamese order). */
  surnameFirst?: boolean
  onSurnameFirstChange?: (value: boolean) => void
  isReadingFile?: boolean
  /** Photo files of a backup with photos; restored when the whole tree is replaced. */
  photos?: number
  /** What the running import is doing, e.g. the photos restored so far. */
  progress?: string | null
  locale: Locale
  isImporting: boolean
  isDownloading: boolean
  downloadError: string | null
  onDownloadBackup: () => void
  onCancel: () => void
  onConfirm: () => void
}

export default function ImportConfirmModal({
  fileName,
  summary,
  mode = 'replace',
  onModeChange,
  warning,
  truncated,
  gedcom,
  surnameFirst = true,
  onSurnameFirstChange,
  isReadingFile = false,
  photos = 0,
  progress = null,
  locale,
  isImporting,
  isDownloading,
  downloadError,
  onDownloadBackup,
  onCancel,
  onConfirm
}: ImportConfirmModalProps) {
  const { t } = useI18n()
  const titleId = useId()
  const append = mode === 'append'
  const exportedDate = formatExportedAt(summary.exportedAt, locale)
  const dialogRef = useModalA11y(() => {
    if (!isImporting) onCancel()
  })
  return (
    <AnimatePresence>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className='items-center justify-center p-4 outline-none open:flex'>
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className='absolute inset-0 cursor-pointer bg-scrim/60'
          onClick={onCancel}
        />
        <m.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className='vui-dialog z-10 w-full max-w-md'>
          <div className='mb-5 flex items-start gap-4'>
            <div
              className={`mt-1 shrink-0 rounded-full p-3 ${
                append
                  ? 'bg-primary-soft text-primary'
                  : 'bg-danger-soft text-danger'
              }`}>
              {append ? (
                <UserPlusIcon className='block size-6' aria-hidden='true' />
              ) : (
                <TriangleAlertIcon
                  className='block size-6'
                  aria-hidden='true'
                />
              )}
            </div>
            <div>
              <h3 id={titleId} className='vui-dialog-title'>
                {t(append ? 'appendConfirmTitle' : 'restoreConfirmTitle')}
              </h3>
              {onModeChange ? (
                <fieldset className='mt-3' disabled={isImporting}>
                  <legend className='text-sm font-medium text-ink'>
                    {t('importModeLegend')}
                  </legend>
                  {(['replace', 'append'] as const).map((value) => (
                    <label key={value} className='vui-check mt-1 flex text-sm'>
                      <input
                        type='radio'
                        className='vui-radio'
                        name={`${titleId}-mode`}
                        checked={mode === value}
                        onChange={() => onModeChange(value)}
                      />
                      {t(
                        value === 'append'
                          ? 'importModeAppend'
                          : 'importModeReplace'
                      )}
                    </label>
                  ))}
                </fieldset>
              ) : null}
              <p className='mt-2 text-sm leading-relaxed text-ink-muted'>
                {t(append ? 'appendConfirmText' : 'restoreConfirmText', {
                  file: fileName
                })}
              </p>
              <p className='mt-3 text-sm font-medium text-ink'>
                {t(append ? 'appendFileContains' : 'restoreFileContains', {
                  persons: summary.persons,
                  relationships: summary.relationships,
                  events: summary.events
                })}
              </p>
              {photos > 0 && !append ? (
                <p className='mt-1 text-sm font-medium text-ink'>
                  {t('restoreFileHasPhotos', { count: photos })}
                </p>
              ) : null}
              {append && (
                <div className='vui-alert mt-3' data-tone='info'>
                  <p className='vui-alert-text text-sm'>{t('appendNotes')}</p>
                </div>
              )}
              {warning && (
                <p
                  role='alert'
                  className='vui-alert mt-3 text-sm'
                  data-tone='accent'>
                  {t(
                    warning === 'ansel'
                      ? 'restoreEncodingAnsel'
                      : 'restoreEncodingReplaced'
                  )}
                </p>
              )}
              {truncated ? (
                <p
                  role='alert'
                  className='vui-alert mt-3 text-sm'
                  data-tone='accent'>
                  {t('restoreTruncated', { count: truncated })}
                </p>
              ) : null}
              {gedcom &&
              (gedcom.sources > 0 ||
                gedcom.missingNotes > 0 ||
                gedcom.droppedFamilyNotes > 0) ? (
                <p
                  role='alert'
                  className='vui-alert mt-3 text-sm'
                  data-tone='accent'>
                  {t('restoreGedcomDropped', {
                    sources: gedcom.sources,
                    missingNotes: gedcom.missingNotes,
                    droppedFamilyNotes: gedcom.droppedFamilyNotes
                  })}
                </p>
              ) : null}
              {gedcom && gedcom.unnamed > 0 ? (
                <p
                  role='alert'
                  className='vui-alert mt-3 text-sm'
                  data-tone='accent'>
                  {t('restoreGedcomUnnamed', {
                    count: gedcom.unnamed,
                    name: t('gedcomUnnamedPerson')
                  })}
                </p>
              ) : null}
              {gedcom && onSurnameFirstChange ? (
                <fieldset
                  className='mt-3'
                  disabled={isImporting || isReadingFile}>
                  <legend className='text-sm font-medium text-ink'>
                    {t('restoreGedcomNameOrder')}
                  </legend>
                  {[true, false].map((value) => (
                    <label
                      key={String(value)}
                      className='vui-check mt-1 flex text-sm'>
                      <input
                        type='radio'
                        className='vui-radio'
                        name={`${titleId}-name-order`}
                        checked={surnameFirst === value}
                        onChange={() => onSurnameFirstChange(value)}
                      />
                      {t(
                        value
                          ? 'restoreGedcomSurnameFirst'
                          : 'restoreGedcomSurnameLast'
                      )}
                    </label>
                  ))}
                </fieldset>
              ) : null}
              {exportedDate && (
                <p className='mt-1 text-sm text-ink-muted'>
                  {t('restoreFileExportedAt', { date: exportedDate })}
                </p>
              )}
              <button
                type='button'
                onClick={onDownloadBackup}
                disabled={isDownloading || isImporting}
                className='vui-btn mt-3'
                data-variant='secondary'
                data-size='sm'>
                <DownloadIcon className='size-4' aria-hidden='true' />
                {isDownloading
                  ? t('processingData')
                  : t('restoreDownloadCurrent')}
              </button>
              {downloadError && (
                <p role='alert' className='mt-2 text-sm text-danger'>
                  {downloadError}
                </p>
              )}
              {!append && (
                <p className='mt-3 text-sm font-medium text-danger'>
                  {t('restoreIrreversible')}
                </p>
              )}
              {progress ? (
                <p role='status' className='mt-3 text-sm text-ink-muted'>
                  {progress}
                </p>
              ) : null}
            </div>
          </div>

          <div className='vui-dialog-actions'>
            <button
              type='button'
              onClick={onCancel}
              data-autofocus
              disabled={isImporting}
              className='vui-btn'
              data-variant='secondary'>
              {t('restoreCancel')}
            </button>
            <button
              type='button'
              onClick={onConfirm}
              disabled={isImporting || isReadingFile}
              className='vui-btn'
              data-variant={append ? 'primary' : 'danger'}>
              {append
                ? t(isImporting ? 'appending' : 'appendConfirm')
                : t(isImporting ? 'restoring' : 'restoreContinue')}
            </button>
          </div>
        </m.div>
      </dialog>
    </AnimatePresence>
  )
}
