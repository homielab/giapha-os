'use client'

import { EmptyState } from '@homielab/vui-react/empty-state'
import { PencilIcon } from '@homielab/vui-react/icons'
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
        className='vui-card space-y-4 p-4 sm:p-6'
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}>
        <div className='vui-field'>
          <label htmlFor='family-introduction' className='vui-label'>
            {t('familyIntroLabel')}
          </label>
          <textarea
            id='family-introduction'
            className='vui-input'
            rows={16}
            maxLength={MAX_INTRODUCTION}
            placeholder={t('familyIntroPlaceholder')}
            value={draft}
            disabled={isSaving}
            onChange={(e) => setDraft(e.target.value)}
          />
          <p className='vui-hint'>{t('familyIntroHint')}</p>
        </div>
        {error && (
          <p role='alert' className='vui-alert text-sm' data-tone='danger'>
            {error}
          </p>
        )}
        <div className='flex justify-end gap-2'>
          <button
            type='button'
            className='vui-btn'
            data-variant='secondary'
            disabled={isSaving}
            onClick={() => {
              setDraft(null)
              setError(null)
            }}>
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
    )

  const editButton = isAdmin && status === 'ok' && (
    <button
      type='button'
      className='vui-btn'
      data-variant='secondary'
      onClick={() => setDraft(introduction)}>
      <PencilIcon className='size-4' aria-hidden='true' />
      {introduction ? t('edit') : t('familyIntroWrite')}
    </button>
  )

  return (
    <div className='space-y-4'>
      {status === 'error' && (
        <p role='alert' className='vui-alert text-sm' data-tone='danger'>
          {t('familySettingsLoadFailed')}
        </p>
      )}
      {isAdmin && status === 'missing' && (
        <p className='vui-alert text-sm' data-tone='accent'>
          {t('familySettingsUpgrade')}
        </p>
      )}
      {introduction ? (
        <>
          <div className='vui-card p-5 text-base leading-relaxed break-words whitespace-pre-line text-ink sm:p-8'>
            {introduction}
          </div>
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
