'use client'

import { useId, useState } from 'react'

import { Field, PersonPick } from '@/components/hall/HallEditLists'
import { MemberAvatarUrls } from '@/components/member/MemberAvatarUrl'
import { useModalA11y } from '@/hooks/useModalA11y'
import { useConnector, useData } from '@/lib/data/ConnectorProvider'
import { galleryPickers } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'
import { saveMeritEntry } from '@/services/hall'
import { formatIsoDay, vnToday } from '@/utils/dateHelpers'
import {
  MERIT_LIMITS,
  parseAmountText,
  type MeritEntry,
  type MeritError
} from '@/utils/hall'

/** Records a contribution in the merit book, or edits one. Administrators only. */
export default function HallMeritDialog({
  hallId,
  entry,
  onClose
}: {
  hallId: string
  /** The entry to edit; none for a new one. */
  entry: MeritEntry | null
  onClose: () => void
}) {
  const { t } = useI18n()
  const { gateway } = useConnector()
  // The members the picker offers; the form works without them while they load.
  const { data: pickers } = useData(galleryPickers)
  const titleId = useId()
  const [name, setName] = useState(entry?.name ?? '')
  const [personId, setPersonId] = useState(entry?.personId ?? null)
  const [anonymous, setAnonymous] = useState(entry?.anonymous ?? false)
  const [amount, setAmount] = useState(entry ? String(entry.amount) : '')
  const [day, setDay] = useState(entry?.day ?? formatIsoDay(vnToday()))
  const [purpose, setPurpose] = useState(entry?.purpose ?? '')
  const [note, setNote] = useState(entry?.note ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestClose = () => {
    if (!isSaving) onClose()
  }
  const dialogRef = useModalA11y(requestClose)

  const message = (reason: MeritError) =>
    reason.code === 'tooLong'
      ? t('hallErrTooLong', { max: reason.max })
      : t(
          reason.code === 'nameRequired'
            ? 'hallMeritErrName'
            : reason.code === 'badAmount'
              ? 'hallMeritErrAmount'
              : 'hallMeritErrDay'
        )

  const submit = async () => {
    setIsSaving(true)
    setError(null)
    try {
      const result = await saveMeritEntry(gateway, {
        id: entry?.id ?? null,
        hallId,
        name,
        personId,
        anonymous,
        amount: parseAmountText(amount),
        day,
        purpose,
        note
      })
      if (result.status === 'saved') onClose()
      else
        setError(
          result.status === 'invalid'
            ? message(result.error)
            : t(result.status === 'missing' ? 'hallUpgrade' : 'hallSaveFailed')
        )
    } catch {
      setError(t('hallSaveFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className='items-center justify-center p-4 outline-none open:flex sm:p-6'>
      <button
        type='button'
        aria-label={t('close')}
        className='absolute inset-0 cursor-pointer bg-scrim/60'
        onClick={requestClose}
      />
      <form
        className='vui-dialog relative max-h-full w-full max-w-lg space-y-4 overflow-y-auto'
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}>
        <h2 id={titleId} className='vui-dialog-title'>
          {t(entry ? 'hallMeritEditTitle' : 'hallMeritAdd')}
        </h2>
        <Field
          label={t('hallMeritName')}
          value={name}
          maxLength={MERIT_LIMITS.name}
          onChange={setName}
        />
        {pickers && (
          <MemberAvatarUrls members={pickers.persons} wholeList>
            <PersonPick
              persons={pickers.persons}
              selectedId={personId}
              onSelect={(person) => {
                setPersonId(person?.id ?? null)
                if (person && !name.trim()) setName(person.full_name)
              }}
            />
          </MemberAvatarUrls>
        )}
        <label className='flex cursor-pointer items-start gap-3'>
          <input
            type='checkbox'
            className='vui-checkbox mt-0.5'
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
          />
          <span>
            <span className='block text-sm font-medium text-ink'>
              {t('hallMeritAnonymousToggle')}
            </span>
            <span className='block text-sm text-ink-muted'>
              {t('hallMeritAnonymousHint')}
            </span>
          </span>
        </label>
        <div className='grid gap-3 sm:grid-cols-2'>
          <Field
            label={t('hallMeritAmount')}
            value={amount}
            inputMode='numeric'
            required
            hint={t('hallMeritAmountHint')}
            onChange={setAmount}
          />
          <label className='vui-field'>
            <span className='vui-label'>{t('hallMeritDay')}</span>
            <input
              type='date'
              className='vui-input'
              value={day}
              required
              onChange={(e) => setDay(e.target.value)}
            />
          </label>
        </div>
        <Field
          label={t('hallMeritPurpose')}
          value={purpose}
          maxLength={MERIT_LIMITS.purpose}
          placeholder={t('hallMeritPurposePlaceholder')}
          onChange={setPurpose}
        />
        <Field
          label={t('hallMeritNote')}
          value={note}
          area
          maxLength={MERIT_LIMITS.note}
          onChange={setNote}
        />
        {error && (
          <p role='alert' className='vui-alert text-sm' data-tone='danger'>
            {error}
          </p>
        )}
        <div className='vui-dialog-actions'>
          <button
            type='button'
            className='vui-btn'
            data-variant='secondary'
            disabled={isSaving}
            onClick={requestClose}>
            {t('cancel')}
          </button>
          <button
            type='submit'
            className='vui-btn'
            data-variant='primary'
            disabled={isSaving}>
            {isSaving ? t('saving') : t('save')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
