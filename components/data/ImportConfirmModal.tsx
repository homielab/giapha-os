'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import {
  DownloadIcon,
  TriangleAlertIcon,
  UserPlusIcon
} from '@homielab/vui-react/icons'
import { RadioGroup } from '@homielab/vui-react/radio-group'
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

/** A question between two paragraphs: its legend and answers in the size of the text. */
const CHOICES =
  'mt-3 gap-1 text-sm [&>legend]:pb-1 [&>legend]:text-sm [&>legend]:font-medium'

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
                <RadioGroup
                  legend={t('importModeLegend')}
                  disabled={isImporting}
                  value={mode}
                  onValueChange={(value) => onModeChange(value as ImportMode)}
                  options={[
                    { value: 'replace', label: t('importModeReplace') },
                    { value: 'append', label: t('importModeAppend') }
                  ]}
                  className={CHOICES}
                />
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
                <Alert className='mt-3 text-sm'>{t('appendNotes')}</Alert>
              )}
              {warning && (
                <Alert role='alert' tone='accent' className='mt-3 text-sm'>
                  {t(
                    warning === 'ansel'
                      ? 'restoreEncodingAnsel'
                      : 'restoreEncodingReplaced'
                  )}
                </Alert>
              )}
              {truncated ? (
                <Alert role='alert' tone='accent' className='mt-3 text-sm'>
                  {t('restoreTruncated', { count: truncated })}
                </Alert>
              ) : null}
              {gedcom &&
              (gedcom.sources > 0 ||
                gedcom.missingNotes > 0 ||
                gedcom.droppedFamilyNotes > 0) ? (
                <Alert role='alert' tone='accent' className='mt-3 text-sm'>
                  {t('restoreGedcomDropped', {
                    sources: gedcom.sources,
                    missingNotes: gedcom.missingNotes,
                    droppedFamilyNotes: gedcom.droppedFamilyNotes
                  })}
                </Alert>
              ) : null}
              {gedcom && gedcom.unnamed > 0 ? (
                <Alert role='alert' tone='accent' className='mt-3 text-sm'>
                  {t('restoreGedcomUnnamed', {
                    count: gedcom.unnamed,
                    name: t('gedcomUnnamedPerson')
                  })}
                </Alert>
              ) : null}
              {gedcom && onSurnameFirstChange ? (
                <RadioGroup
                  legend={t('restoreGedcomNameOrder')}
                  disabled={isImporting || isReadingFile}
                  value={surnameFirst ? 'first' : 'last'}
                  onValueChange={(value) =>
                    onSurnameFirstChange(value === 'first')
                  }
                  options={[
                    { value: 'first', label: t('restoreGedcomSurnameFirst') },
                    { value: 'last', label: t('restoreGedcomSurnameLast') }
                  ]}
                  className={CHOICES}
                />
              ) : null}
              {exportedDate && (
                <p className='mt-1 text-sm text-ink-muted'>
                  {t('restoreFileExportedAt', { date: exportedDate })}
                </p>
              )}
              <Button
                variant='secondary'
                size='sm'
                icon={<DownloadIcon className='block size-4' />}
                onClick={onDownloadBackup}
                loading={isDownloading}
                disabled={isImporting}
                className='mt-3'>
                {isDownloading
                  ? t('processingData')
                  : t('restoreDownloadCurrent')}
              </Button>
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
            <Button
              variant='secondary'
              onClick={onCancel}
              data-autofocus
              disabled={isImporting}>
              {t('restoreCancel')}
            </Button>
            <Button
              variant={append ? 'primary' : 'danger'}
              onClick={onConfirm}
              loading={isImporting}
              disabled={isReadingFile}>
              {append
                ? t(isImporting ? 'appending' : 'appendConfirm')
                : t(isImporting ? 'restoring' : 'restoreContinue')}
            </Button>
          </div>
        </m.div>
      </dialog>
    </AnimatePresence>
  )
}
