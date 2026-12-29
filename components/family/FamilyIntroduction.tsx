'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { EmptyState } from '@homielab/vui-react/empty-state'
import { PencilIcon } from '@homielab/vui-react/icons'
import { Textarea } from '@homielab/vui-react/textarea'
import { useState } from 'react'

import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { saveFamilyIntroduction } from '@/services/settings'
import { MAX_INTRODUCTION, type FamilySettings } from '@/utils/familySettings'

interface Props {
  introduction: string
  status: FamilySettings['status']
  isAdmin: boolean
}

/** The text about the family; admins edit it in place. */
export default function FamilyIntroduction({
  introduction,
  status,
  isAdmin
}: Props) {
  const { t } = useI18n()
  const { gateway } = useConnector()
  /** null: reading, not editing. */
  const [draft, setDraft] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (draft === null) return
    setIsSaving(true)
    setError(null)
    try {
      const saved = await saveFamilyIntroduction(gateway, draft)
      if (saved !== 'ok') {
        setError(
          saved === 'too_long'
            ? t('familyIntroTooLong', { max: MAX_INTRODUCTION })
            : t(
                saved === 'missing'
                  ? 'familySettingsUpgrade'
                  : 'familySettingsSaveFailed'
              )
        )
        return
      }
      setDraft(null)
    } catch {
      setError(t('familySettingsSaveFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  if (draft !== null)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}>
        <Card role='none' className='*:gap-4 *:p-4 sm:*:p-6'>
          <Textarea
            id='family-introduction'
            label={t('familyIntroLabel')}
            hint={t('familyIntroHint')}
            rows={16}
            maxLength={MAX_INTRODUCTION}
            placeholder={t('familyIntroPlaceholder')}
            value={draft}
            disabled={isSaving}
            onChange={(e) => setDraft(e.target.value)}
          />
          {error && (
            <Alert tone='danger' live className='text-sm'>
              {error}
            </Alert>
          )}
          <div className='flex justify-end gap-2'>
            <Button
              variant='secondary'
              disabled={isSaving}
              onClick={() => {
                setDraft(null)
                setError(null)
              }}>
              {t('cancel')}
            </Button>
            <Button type='submit' loading={isSaving}>
              {isSaving ? t('saving') : t('save')}
            </Button>
          </div>
        </Card>
      </form>
    )

  const editButton = isAdmin && status === 'ok' && (
    <Button variant='secondary' onClick={() => setDraft(introduction)}>
      <PencilIcon className='size-4' aria-hidden='true' />
      {introduction ? t('edit') : t('familyIntroWrite')}
    </Button>
  )

  return (
    <div className='space-y-4'>
      {status === 'error' && (
        <Alert tone='danger' live className='text-sm'>
          {t('familySettingsLoadFailed')}
        </Alert>
      )}
      {isAdmin && status === 'missing' && (
        <Alert tone='accent' className='text-sm'>
          {t('familySettingsUpgrade')}
        </Alert>
      )}
      {introduction ? (
        <>
          <Card
            role='none'
            className='text-base leading-relaxed break-words whitespace-pre-line text-ink *:block *:p-5 sm:*:p-8'>
            {introduction}
          </Card>
          <p className='text-small text-ink-muted'>{t('footerDisclaimer')}</p>
          {editButton}
        </>
      ) : (
        status !== 'error' && (
          <EmptyState
            headingLevel={2}
            title={t('familyIntroEmpty')}
            actions={editButton || undefined}
          />
        )
      )}
    </div>
  )
}
