'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Input } from '@homielab/vui-react/input'
import { AnimatePresence, m } from 'framer-motion'
import Link from 'next/link'
import { useId, useState } from 'react'

import ImportStatusMessage from '@/components/data/ImportStatusMessage'
import MergeWarnings from '@/components/member/MergeWarnings'
import type { MergeSummary } from '@/connectors'
import type { DuplicateGroupMember } from '@/core/members/duplicatePeople'
import { deathYearOf } from '@/core/members/memberSearch'
import { useModalA11y } from '@/hooks/useModalA11y'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { loadMergePreview, mergeMembers } from '@/services/members'
import { mergeFailureMessage } from '@/utils/dataMessages'
import { memberSearchCache } from '@/utils/memberSearchCache'
import {
  canConfirmMerge,
  mergeIdsProblem,
  type MergePreview
} from '@/utils/mergePersons'

interface MergePersonsModalProps {
  members: DuplicateGroupMember[]
  onMerged: (mergedIds: string[], summary: MergeSummary) => void
  onCancel: () => void
}

/**
 * Merge two members of one duplicate group: pick the keeper, review what
 * moves over, confirm by typing the dropped member's name. There is no undo,
 * so the modal asks for a backup first.
 */
export default function MergePersonsModal({
  members,
  onMerged,
  onCancel
}: MergePersonsModalProps) {
  const { t } = useI18n()
  const connector = useConnector()
  const titleId = useId()
  const [keepId, setKeepId] = useState(members[0]?.id ?? '')
  const [dropId, setDropId] = useState(members[1]?.id ?? '')
  const [preview, setPreview] = useState<MergePreview | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [isMerging, setIsMerging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const dialogRef = useModalA11y(() => {
    if (!isMerging) onCancel()
  })

  const drop = members.find((member) => member.id === dropId)
  const canMerge =
    keepId !== '' &&
    dropId !== '' &&
    keepId !== dropId &&
    canConfirmMerge({
      preview,
      acknowledged,
      confirmText,
      dropName: drop?.full_name
    })
  // With warnings, the name can only be typed once they are acknowledged.
  const needsAcknowledge =
    preview != null && preview.warnings.length > 0 && !acknowledged

  const pickMember = (picker: 'keep' | 'drop', id: string) => {
    if (picker === 'keep') {
      setKeepId(id)
      if (id === dropId) setDropId(members.find((m) => m.id !== id)?.id ?? '')
    } else {
      setDropId(id)
      if (id === keepId) setKeepId(members.find((m) => m.id !== id)?.id ?? '')
    }
    setPreview(null)
    setPreviewError(null)
    setConfirmText('')
    setAcknowledged(false)
    setError(null)
  }

  const loadPreview = async () => {
    const problem = mergeIdsProblem(keepId, dropId)
    if (problem === 'same') return
    if (problem === 'invalid') return setPreviewError(t('mergeInvalidMember'))
    setIsLoadingPreview(true)
    setPreviewError(null)
    try {
      const found = await loadMergePreview(connector.gateway, keepId, dropId)
      if (found) setPreview(found)
      else setPreviewError(t('mergeMemberMissing'))
    } catch (error: unknown) {
      console.error('Cannot preview the merge:', error)
      setPreviewError(t('mergePreviewFailed'))
    } finally {
      setIsLoadingPreview(false)
    }
  }

  const submit = async () => {
    if (!canMerge || isMerging) return
    setIsMerging(true)
    setError(null)
    try {
      // One transaction in the data source, which also checks who may merge.
      const summary = await mergeMembers(connector, keepId, dropId)
      memberSearchCache.clear()
      onMerged([keepId, dropId], summary)
    } catch (error: unknown) {
      setError(mergeFailureMessage(error, t))
    } finally {
      setIsMerging(false)
    }
  }

  const years = (birth: number | null, death: number | null) =>
    `${birth ?? '?'} – ${death ?? ''}`.trim()

  const relationshipLabel = (type: string, name: string) => {
    const kind =
      type === 'marriage'
        ? t('mergeRelMarriage')
        : type === 'adopted_child'
          ? t('mergeRelAdopted')
          : t('mergeRelChild')
    return `${kind} ${name}`
  }

  const hasPreviewChanges =
    preview != null &&
    (preview.moved.length > 0 ||
      preview.droppedPair.length > 0 ||
      preview.droppedDuplicates.length > 0 ||
      preview.personFills.length > 0 ||
      preview.privateMoved ||
      preview.privateFills.length > 0 ||
      preview.otherNamesAdded.length > 0 ||
      preview.noteAppended)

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
          className='vui-dialog z-10 w-full max-w-2xl'>
          <h2 id={titleId} className='vui-dialog-title'>
            {t('mergeTitle')}
          </h2>
          <p className='mt-1 text-sm text-ink-muted'>{t('mergeDescription')}</p>

          <Alert tone='accent' className='mt-4'>
            {t('mergeBackupFirst')}{' '}
            <Link href='/dashboard/data' className='font-medium underline'>
              {t('mergeBackupLink')}
            </Link>
          </Alert>

          <div className='mt-4 space-y-2'>
            <p className='text-sm font-semibold text-ink'>
              {t('mergeKeepTag')} / {t('mergeDropTag')}
            </p>
            {members.map((member) => (
              <div
                key={member.id}
                className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border p-3 text-sm ${
                  member.id === keepId
                    ? 'border-success/30 bg-success-soft'
                    : member.id === dropId
                      ? 'border-danger/30 bg-danger-soft'
                      : 'border-line'
                }`}>
                <span className='min-w-40 flex-1'>
                  <span className='block font-medium text-ink'>
                    {member.full_name}
                  </span>
                  <span className='block text-sm text-ink-muted'>
                    {t('duplicateScanYears')}:{' '}
                    {years(member.birth_year, deathYearOf(member))}
                  </span>
                </span>
                <label className='vui-check'>
                  <input
                    type='radio'
                    className='vui-radio'
                    name='merge-keep'
                    checked={member.id === keepId}
                    onChange={() => pickMember('keep', member.id)}
                  />
                  {t('mergeKeepTag')}
                </label>
                <label className='vui-check'>
                  <input
                    type='radio'
                    className='vui-radio'
                    name='merge-drop'
                    checked={member.id === dropId}
                    onChange={() => pickMember('drop', member.id)}
                  />
                  {t('mergeDropTag')}
                </label>
              </div>
            ))}
          </div>
          <p className='mt-2 text-sm text-ink-muted'>{t('mergeKeeperHint')}</p>

          {keepId !== dropId && keepId !== '' && dropId !== '' && (
            <>
              {!preview && !previewError && (
                <Button
                  variant='secondary'
                  loading={isLoadingPreview}
                  onClick={loadPreview}
                  className='mt-4'>
                  {isLoadingPreview
                    ? t('mergePreviewLoading')
                    : t('mergePreviewButton')}
                </Button>
              )}

              {previewError && (
                <div className='mt-4'>
                  <ImportStatusMessage
                    status={{ type: 'error', message: previewError }}
                  />
                </div>
              )}

              {preview && (
                <div className='mt-4 space-y-3 rounded-lg border border-line p-4 text-sm'>
                  {!hasPreviewChanges && (
                    <p className='text-ink-muted'>{t('mergeNothingToMove')}</p>
                  )}
                  {preview.moved.length > 0 && (
                    <div>
                      <p className='font-medium text-ink'>
                        {t('mergeMoved', { count: preview.moved.length })}
                      </p>
                      <ul className='mt-1 list-disc pl-5 text-ink-muted'>
                        {preview.moved.map((rel) => (
                          <li key={rel.id}>
                            {relationshipLabel(rel.type, rel.otherName ?? '')}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {preview.droppedPair.length > 0 && (
                    <p className='text-ink-muted'>
                      {t('mergeDroppedPair', {
                        count: preview.droppedPair.length
                      })}
                    </p>
                  )}
                  {preview.droppedDuplicates.length > 0 && (
                    <div>
                      <p className='font-medium text-ink'>
                        {t('mergeDroppedDuplicates', {
                          count: preview.droppedDuplicates.length
                        })}
                      </p>
                      <ul className='mt-1 list-disc pl-5 text-ink-muted'>
                        {preview.droppedDuplicates.map((rel) => (
                          <li key={rel.id}>
                            {relationshipLabel(rel.type, rel.otherName ?? '')}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {preview.personFills.length > 0 && (
                    <div>
                      <p className='font-medium text-ink'>
                        {t('mergeFieldsFilled', {
                          count: preview.personFills.length
                        })}
                      </p>
                      <ul className='mt-1 list-disc pl-5 text-ink-muted'>
                        {preview.personFills.map((fill) => (
                          <li key={fill.key}>
                            {t(`mergeField_${fill.key}`)}:{' '}
                            {typeof fill.value === 'boolean'
                              ? t(fill.value ? 'mergeYes' : 'mergeNo')
                              : fill.value}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {preview.privateMoved && (
                    <p className='text-ink-muted'>{t('mergePrivateMoved')}</p>
                  )}
                  {preview.privateFills.length > 0 && (
                    <div>
                      <p className='font-medium text-ink'>
                        {t('mergePrivateFilled', {
                          count: preview.privateFills.length
                        })}
                      </p>
                      <ul className='mt-1 list-disc pl-5 text-ink-muted'>
                        {preview.privateFills.map((fill) => (
                          <li key={fill.key}>
                            {t(`mergePrivate_${fill.key}`)}: {fill.value}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {preview.otherNamesAdded.length > 0 && (
                    <p className='text-ink-muted'>
                      {t('mergeOtherNames', {
                        names: preview.otherNamesAdded.join(', ')
                      })}
                    </p>
                  )}
                  {preview.noteAppended && (
                    <p className='text-ink-muted'>{t('mergeNoteAppended')}</p>
                  )}
                  {preview.moved.length === 0 &&
                    preview.droppedDuplicates.length === 0 &&
                    preview.personFills.length === 0 && (
                      <p className='text-sm text-ink-muted'>
                        {t('mergeNoRelationships')}
                      </p>
                    )}
                </div>
              )}

              {preview && (
                <MergeWarnings
                  warnings={preview.warnings}
                  acknowledged={acknowledged}
                  onAcknowledgedChange={setAcknowledged}
                />
              )}

              <Input
                label={t('mergeConfirmLabel', { name: drop?.full_name ?? '' })}
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                disabled={!preview || needsAcknowledge}
                fieldClassName='mt-4'
              />

              {error && (
                <div className='mt-3'>
                  <ImportStatusMessage
                    status={{ type: 'error', message: error }}
                  />
                </div>
              )}

              <div className='vui-dialog-actions'>
                <Button
                  variant='secondary'
                  onClick={onCancel}
                  disabled={isMerging}
                  data-autofocus>
                  {t('cancel')}
                </Button>
                <Button
                  variant='danger'
                  loading={isMerging}
                  onClick={submit}
                  disabled={!canMerge}
                  className='shrink-0'>
                  {isMerging ? t('mergeMerging') : t('mergeConfirmButton')}
                </Button>
              </div>
            </>
          )}
        </m.div>
      </dialog>
    </AnimatePresence>
  )
}
