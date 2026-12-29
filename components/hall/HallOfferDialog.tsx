'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle
} from '@homielab/vui-react/dialog'
import { Input } from '@homielab/vui-react/input'
import { Textarea } from '@homielab/vui-react/textarea'
import { useRef, useState } from 'react'

import DiscardChangesDialog from '@/components/member/DiscardChangesDialog'
import { useDialogClose } from '@/hooks/useDialogClose'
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
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(defaultName)
  const [prayer, setPrayer] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [askDiscard, setAskDiscard] = useState(false)
  const requestClose = () => {
    if (isSaving) return
    if (prayer.trim() || name !== defaultName) setAskDiscard(true)
    else onClose()
  }
  const onOpenChange = useDialogClose(true, requestClose)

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
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={null}
        initialFocus={nameRef}
        className='max-w-md'>
        <form
          className='space-y-4'
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}>
          <DialogTitle>{t('hallOfferDialogTitle')}</DialogTitle>
          <Input
            label={t('hallOfferName')}
            hint={t('hallOfferNameHint')}
            ref={nameRef}
            value={name}
            maxLength={MAX_OFFERED_BY}
            autoComplete='name'
            disabled={isSaving}
            onChange={(e) => setName(e.target.value)}
          />
          <Textarea
            label={t('hallOfferPrayer')}
            hint={t('hallOfferPrayerHint')}
            rows={4}
            value={prayer}
            maxLength={MAX_PRAYER}
            disabled={isSaving}
            onChange={(e) => setPrayer(e.target.value)}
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
              {t('hallOffer')}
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
