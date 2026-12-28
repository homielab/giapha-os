'use client'

import { useEffect, useState } from 'react'

import { inShell, installNewVersion, newVersion } from '@/lib/app/shell'
import { useI18n } from '@/lib/i18n/useI18n'

const releasePage = (version: string) =>
  `https://github.com/homielab/giapha-os/releases/tag/v${version}`

/**
 * The desktop app's word that a newer version is out, above every page. Asked once when the
 * app starts; nothing is downloaded until the person says so, and "later" hides it until the
 * next start. Without Internet, or when the Microsoft Store updates this copy, it says
 * nothing.
 */
export default function UpdateNotice() {
  const { t } = useI18n()
  const [version, setVersion] = useState<string | null>(null)
  const [state, setState] = useState<'offered' | 'installing' | 'failed'>(
    'offered'
  )

  useEffect(() => {
    if (!inShell()) return
    let left = false
    newVersion().then(
      (found) => left || setVersion(found),
      (error) => console.warn('Looking for a new version failed:', error)
    )
    return () => {
      left = true
    }
  }, [])

  if (!version) return null

  const install = () => {
    setState('installing')
    installNewVersion().catch((error) => {
      console.error('Installing the new version failed:', error)
      setState('failed')
    })
  }
  const installing = state === 'installing'

  return (
    <div className='bg-canvas py-3 print:hidden'>
      <div
        role='status'
        className='vui-alert mx-auto w-[calc(100%-2rem)] max-w-5xl'
        data-tone={state === 'failed' ? 'danger' : 'info'}>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <p className='font-semibold text-ink'>
              {t('updateTitle', { version })}
            </p>
            <p className='vui-alert-text text-sm'>
              {state === 'failed' ? t('updateFailed') : t('updateText')}{' '}
              <a
                href={releasePage(version)}
                className='font-medium text-primary underline underline-offset-2'>
                {t('updateChanges')}
              </a>
            </p>
          </div>
          <div className='flex shrink-0 gap-2'>
            {!installing && (
              <button
                type='button'
                onClick={() => setVersion(null)}
                className='vui-btn'
                data-variant='ghost'
                data-size='sm'>
                {t('updateLater')}
              </button>
            )}
            <button
              type='button'
              onClick={install}
              disabled={installing}
              className='vui-btn'
              data-variant='primary'
              data-size='sm'>
              {installing ? t('updateInstalling') : t('updateInstall')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
