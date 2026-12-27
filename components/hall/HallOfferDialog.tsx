'use client'

import { useId, useState } from 'react'

import { useModalA11y } from '@/hooks/useModalA11y'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { offerIncense } from '@/services/hall'
import { vnToday } from '@/utils/dateHelpers'
import { MAX_OFFERED_BY, MAX_PRAYER } from '@/utils/hall/incense'
import { occasionLabel } from '@/utils/hall/messages'
import type { IncenseOffering } from '@/utils/hall/types'

interface Props {
  hallId: string
  defaultName: string
  forPersonId: string | null
  onClose: () => void
  onOffered: (offering: IncenseOffering) => void
}

/** Asks for the name to offer incense in and an optional, private prayer. */
export default function HallOfferDialog({
  hallId,
  defaultName,
  forPersonId,
  onClose,
  onOffered
}: Props) {
  const { t } = useI18n()
  const { gateway } = useConnector()
  const { session } = useAppConfig()
  const titleId = useId()
  const nameId = useId()
  const prayerId = useId()
  const [name, setName] = useState(defaultName)
  const [prayer, setPrayer] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestClose = () => {
    if (!isSaving) onClose()
  }
  const dialogRef = useModalA11y(requestClose)

  const submit = async () => {
    if (!name.trim()) {
      setError(t('hallOfferNameRequired'))
      return
    }
    setIsSaving(true)
    setError(null)
    try {
      const result = await offerIncense(gateway, {
        hallId,
        userId: session.userId,
        name,
        prayer,
        forPersonId,
        occasion: (hall, persons) => occasionLabel(hall, persons, vnToday(), t)
      })
      if ('offering' in result) onOffered(result.offering)
      else if (result.status === 'too_long')
        setError(t('hallErrTooLong', { max: result.max }))
      else
        setError(
          t(
            result.status === 'name_required'
              ? 'hallOfferNameRequired'
              : result.status === 'disabled'
                ? 'hallOfferDisabled'
                : 'hallOfferFailed'
          )
        )
    } catch {
      setError(t('hallOfferFailed'))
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
        className='vui-dialog relative w-full max-w-md space-y-4'
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}>
        <h2 id={titleId} className='vui-dialog-title'>
          {t('hallOfferDialogTitle')}
        </h2>
        <div className='vui-field'>
          <label htmlFor={nameId} className='vui-label'>
            {t('hallOfferName')}
          </label>
          <input
            id={nameId}
            className='vui-input'
            data-autofocus
            value={name}
            maxLength={MAX_OFFERED_BY}
            autoComplete='name'
            disabled={isSaving}
            onChange={(e) => setName(e.target.value)}
          />
          <p className='vui-hint'>{t('hallOfferNameHint')}</p>
        </div>
        <div className='vui-field'>
          <label htmlFor={prayerId} className='vui-label'>
            {t('hallOfferPrayer')}
          </label>
          <textarea
            id={prayerId}
            className='vui-input'
            rows={4}
            value={prayer}
            maxLength={MAX_PRAYER}
            disabled={isSaving}
            onChange={(e) => setPrayer(e.target.value)}
          />
          <p className='vui-hint'>{t('hallOfferPrayerHint')}</p>
        </div>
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
            {t('hallOffer')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
