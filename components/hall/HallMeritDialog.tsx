'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Checkbox } from '@homielab/vui-react/checkbox'
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle
} from '@homielab/vui-react/dialog'
import { Input } from '@homielab/vui-react/input'
import { useState } from 'react'

import { Field, PersonPick } from '@/components/hall/HallEditLists'
import DiscardChangesDialog from '@/components/member/DiscardChangesDialog'
import { MemberAvatarUrls } from '@/components/member/MemberAvatarUrl'
import { useDialogClose } from '@/hooks/useDialogClose'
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
  const [name, setName] = useState(entry?.name ?? '')
  const [personId, setPersonId] = useState(entry?.personId ?? null)
  const [anonymous, setAnonymous] = useState(entry?.anonymous ?? false)
  const [amount, setAmount] = useState(entry ? String(entry.amount) : '')
  const [day, setDay] = useState(entry?.day ?? formatIsoDay(vnToday()))
  const [purpose, setPurpose] = useState(entry?.purpose ?? '')
  const [note, setNote] = useState(entry?.note ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [askDiscard, setAskDiscard] = useState(false)
  const values = JSON.stringify([
    name,
    personId,
    anonymous,
    amount,
    day,
    purpose,
    note
  ])
  const [savedValues] = useState(values)
  const requestClose = () => {
    if (isSaving) return
    if (values !== savedValues) setAskDiscard(true)
    else onClose()
  }
  const onOpenChange = useDialogClose(true, requestClose)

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
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent closeLabel={null}>
        <form
          className='space-y-4'
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}>
          <DialogTitle>
            {t(entry ? 'hallMeritEditTitle' : 'hallMeritAdd')}
          </DialogTitle>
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
          <Checkbox
            label={
              <span className='text-sm font-medium'>
                {t('hallMeritAnonymousToggle')}
              </span>
            }
            hint={t('hallMeritAnonymousHint')}
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
          />
          <div className='grid gap-3 sm:grid-cols-2'>
            <Field
              label={t('hallMeritAmount')}
              value={amount}
              inputMode='numeric'
              required
              hint={t('hallMeritAmountHint')}
              onChange={setAmount}
            />
            <Input
              label={t('hallMeritDay')}
              type='date'
              value={day}
              required
              onChange={(e) => setDay(e.target.value)}
            />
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
            <Alert tone='danger' live className='text-sm'>
              {error}
            </Alert>
          )}
          <DialogActions>
            <Button
              variant='secondary'
              disabled={isSaving}
              onClick={requestClose}>
              {t('cancel')}
            </Button>
            <Button type='submit' loading={isSaving}>
              {isSaving ? t('saving') : t('save')}
            </Button>
          </DialogActions>
        </form>
        {askDiscard && (
          <DiscardChangesDialog
            onKeepEditing={() => setAskDiscard(false)}
            onDiscard={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
