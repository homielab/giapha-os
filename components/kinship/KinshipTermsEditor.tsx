'use client'

import { PlusIcon, Trash2Icon } from '@homielab/vui-react/icons'
import { useState } from 'react'

import {
  COMMON_KINSHIP_TERMS,
  MAX_CUSTOM_TERMS,
  MAX_TERM_LENGTH,
  type KinshipTermMap
} from '@/core/kinship/kinshipCustomTerms'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { saveKinshipTerms } from '@/services/settings'

interface Row {
  key: number
  from: string
  to: string
}

const toRows = (terms: KinshipTermMap): Row[] =>
  Object.entries(terms).map(([from, to], key) => ({ key, from, to }))

/** Admins replace default kinship terms with the ones their family uses. */
export default function KinshipTermsEditor({
  terms
}: {
  terms: KinshipTermMap
}) {
  const { t } = useI18n()
  const { gateway } = useConnector()
  const [rows, setRows] = useState<Row[]>(() => toRows(terms))
  const [nextKey, setNextKey] = useState(rows.length)
  const [isSaving, setIsSaving] = useState(false)
  const [status, setStatus] = useState<{
    tone: 'success' | 'danger'
    text: string
  } | null>(null)

  const change = (next: Row[]) => {
    setRows(next)
    setStatus(null)
  }
  const edit = (key: number, values: Partial<Row>) =>
    change(rows.map((row) => (row.key === key ? { ...row, ...values } : row)))

  const save = async () => {
    const filled = rows.filter((row) => row.from.trim() || row.to.trim())
    const names = filled.map((row) => row.from.trim())
    if (filled.some((row) => !row.from.trim() || !row.to.trim())) {
      setStatus({ tone: 'danger', text: t('kinshipTermsIncomplete') })
      return
    }
    if (new Set(names).size < names.length) {
      setStatus({ tone: 'danger', text: t('kinshipTermsDuplicate') })
      return
    }
    setIsSaving(true)
    setStatus(null)
    try {
      const saved = await saveKinshipTerms(
        gateway,
        Object.fromEntries(filled.map((row) => [row.from, row.to]))
      )
      if (saved !== 'ok') {
        setStatus({
          tone: 'danger',
          text: t(
            saved === 'missing'
              ? 'familySettingsUpgrade'
              : 'familySettingsSaveFailed'
          )
        })
        return
      }
      setRows(filled)
      setStatus({ tone: 'success', text: t('kinshipTermsSaved') })
    } catch {
      setStatus({ tone: 'danger', text: t('familySettingsSaveFailed') })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <details className='border-t border-line pt-4'>
      <summary className='cursor-pointer text-sm font-medium text-ink'>
        {t('kinshipTermsTitle')}
      </summary>
      <form
        className='mt-3 space-y-4'
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}>
        <p className='text-sm text-ink-muted'>{t('kinshipTermsDescription')}</p>
        <datalist id='kinship-default-terms'>
          {COMMON_KINSHIP_TERMS.map((term) => (
            <option key={term} value={term} />
          ))}
        </datalist>
        {rows.map((row) => (
          <div key={row.key} className='flex items-center gap-2'>
            <input
              className='vui-input min-w-0 flex-1'
              list='kinship-default-terms'
              aria-label={t('kinshipTermsDefault')}
              placeholder={t('kinshipTermsDefault')}
              maxLength={MAX_TERM_LENGTH}
              value={row.from}
              disabled={isSaving}
              onChange={(e) => edit(row.key, { from: e.target.value })}
            />
            <span aria-hidden='true' className='text-ink-muted'>
              →
            </span>
            <input
              className='vui-input min-w-0 flex-1'
              aria-label={t('kinshipTermsCustom')}
              placeholder={t('kinshipTermsCustom')}
              maxLength={MAX_TERM_LENGTH}
              value={row.to}
              disabled={isSaving}
              onChange={(e) => edit(row.key, { to: e.target.value })}
            />
            <button
              type='button'
              className='vui-btn shrink-0'
              data-variant='quiet'
              data-icon
              aria-label={`${t('remove')} ${row.from}`.trim()}
              title={t('remove')}
              disabled={isSaving}
              onClick={() => change(rows.filter((r) => r.key !== row.key))}>
              <Trash2Icon className='size-4' aria-hidden='true' />
            </button>
          </div>
        ))}
        {status && (
          <p
            role={status.tone === 'danger' ? 'alert' : 'status'}
            className='vui-alert text-sm'
            data-tone={status.tone}>
            {status.text}
          </p>
        )}
        <div className='flex flex-wrap justify-between gap-2'>
          <button
            type='button'
            className='vui-btn'
            data-variant='secondary'
            disabled={isSaving || rows.length >= MAX_CUSTOM_TERMS}
            onClick={() => {
              change([...rows, { key: nextKey, from: '', to: '' }])
              setNextKey(nextKey + 1)
            }}>
            <PlusIcon className='size-4' aria-hidden='true' />
            {t('kinshipTermsAdd')}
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
    </details>
  )
}
