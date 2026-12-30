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

import { useDialogClose } from '@/hooks/useDialogClose'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  errorMessage,
  saveDivorce,
  type SaveDivorceResult
} from '@/services/relationships'

import type { EnrichedRelationship } from './relationshipTypes'

const ERROR_KEYS = {
  invalidYear: 'divorceInvalidYear',
  futureYear: 'divorceFutureYear',
  upgrade: 'divorceUpgradeDatabase',
  refused: 'divorceNotSaved'
} as const satisfies Record<Exclude<SaveDivorceResult, 'saved'>, string>

/** Records that a marriage ended in divorce, changes the year, or takes it back. */
export default function DivorceDialog({
  marriage,
  onClose,
  onSaved
}: {
  marriage: EnrichedRelationship
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useI18n()
  const { gateway } = useConnector()
  // Opened on a lasting marriage, it is there to record the divorce.
  const [divorced, setDivorced] = useState(true)
  const [year, setYear] = useState(marriage.divorceYear?.toString() ?? '')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestClose = () => {
    if (!isSaving) onClose()
  }
  const onOpenChange = useDialogClose(true, requestClose)

  const submit = async () => {
    setIsSaving(true)
    setError(null)
    try {
      const result = await saveDivorce(gateway, marriage.id, { divorced, year })
      if (result === 'saved') {
        onClose()
        onSaved()
      } else setError(t(ERROR_KEYS[result]))
    } catch (err) {
      setError(t('divorceSaveError', { error: errorMessage(err) }))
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
            {t('divorceFrom', { name: marriage.targetPerson.full_name })}
          </DialogTitle>
          <Checkbox
            label={t('divorced')}
            hint={t('divorceHint')}
            checked={divorced}
            onChange={(e) => setDivorced(e.target.checked)}
          />
          {divorced && (
            <Input
              label={t('divorceYear')}
              inputMode='numeric'
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          )}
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
      </DialogContent>
    </Dialog>
  )
}
