'use client'

import { AnimatePresence, m } from 'framer-motion'
import { AlertTriangle, Download, UserPlus } from 'lucide-react'
import { useId } from 'react'

import { useModalA11y } from '@/hooks/useModalA11y'
import type { Locale } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'
import type { ImportMode } from '@/utils/appendImport'
import {
  formatExportedAt,
  type BackupSummary,
  type RestoreWarning
} from '@/utils/backupSummary'
import type { GedcomImportStats } from '@/utils/gedcom'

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
          className='absolute inset-0 cursor-pointer bg-scrim/40 backdrop-blur-sm'
          onClick={onCancel}
        />
        <m.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className='relative z-10 w-full max-w-md rounded-lg border border-line bg-raised p-6'>
          <div className='mb-5 flex items-start gap-4'>
            <div
              className={`mt-1 shrink-0 rounded-full p-3 ${
                append
                  ? 'bg-primary-soft/50 text-primary'
                  : 'bg-danger-soft/50 text-danger'
              }`}>
              {append ? (
                <UserPlus className='size-6' aria-hidden='true' />
              ) : (
                <AlertTriangle className='size-6' aria-hidden='true' />
              )}
            </div>
            <div>
              <h3 id={titleId} className='text-lg font-semibold text-ink'>
                {t(append ? 'appendConfirmTitle' : 'restoreConfirmTitle')}
              </h3>
              {onModeChange ? (
                <fieldset className='mt-3' disabled={isImporting}>
                  <legend className='text-sm font-medium text-ink'>
                    {t('importModeLegend')}
                  </legend>
                  {(['replace', 'append'] as const).map((value) => (
                    <label
                      key={value}
                      className='mt-1 flex items-center gap-2 text-sm text-ink'>
                      <input
                        type='radio'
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
              {append && (
                <p className='mt-3 rounded-md bg-sunken p-2 text-sm text-ink'>
                  {t('appendNotes')}
                </p>
              )}
              {warning && (
                <p
                  role='alert'
                  className='mt-3 rounded-md bg-primary-soft p-2 text-sm text-primary'>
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
                  className='mt-3 rounded-md bg-primary-soft p-2 text-sm text-primary'>
                  {t('restoreTruncated', { count: truncated })}
                </p>
              ) : null}
              {gedcom &&
              (gedcom.sources > 0 ||
                gedcom.missingNotes > 0 ||
                gedcom.droppedFamilyNotes > 0) ? (
                <p
                  role='alert'
                  className='mt-3 rounded-md bg-primary-soft p-2 text-sm text-primary'>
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
                  className='mt-3 rounded-md bg-primary-soft p-2 text-sm text-primary'>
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
                      className='mt-1 flex items-center gap-2 text-sm text-ink'>
                      <input
                        type='radio'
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
                className='mt-3 inline-flex items-center gap-2 rounded-lg bg-sunken px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-line disabled:opacity-50'>
                <Download className='size-4' />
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
            </div>
          </div>

          <div className='mt-6 flex justify-end gap-3'>
            <button
              onClick={onCancel}
              data-autofocus
              disabled={isImporting}
              className='rounded-lg bg-sunken px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-line hover:text-ink'>
              {t('restoreCancel')}
            </button>
            <button
              onClick={onConfirm}
              disabled={isImporting || isReadingFile}
              className={`rounded-lg px-4 py-2 text-sm font-medium text-on-primary shadow-sm transition-colors disabled:opacity-50 ${
                append
                  ? 'bg-primary hover:bg-primary-hover'
                  : 'bg-danger hover:bg-danger'
              }`}>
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
