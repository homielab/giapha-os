'use client'

import { Card } from '@homielab/vui-react/card'
import { useSyncExternalStore } from 'react'

import AppDownloads from '@/components/sources/AppDownloads'
import { QrCode } from '@/components/ui/QrCode'
import { siteAddress } from '@/lib/appLinks'
import { useI18n } from '@/lib/i18n/useI18n'

const subscribe = () => () => {}

/**
 * The dashboard's "Use the app" page: where to get the app, and this family tree's address
 * as text and as a QR code. The code holds the address alone, never an account.
 */
export default function UseAppView() {
  const { t } = useI18n()
  // Known in the browser only: the address people really reach this site at.
  const address = useSyncExternalStore(
    subscribe,
    () => siteAddress(window.location.href),
    () => null
  )
  return (
    <main className='mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 sm:p-8'>
      <div>
        <h1 className='font-display text-title font-semibold text-ink'>
          {t('useAppTitle')}
        </h1>
        <p className='mt-2 text-sm leading-relaxed text-ink-muted'>
          {t('useAppText', { devices: t('appDevices') })}
        </p>
      </div>

      <AppDownloads />

      <Card role='none' className='*:gap-3 *:p-5 sm:*:p-6'>
        <h2 className='font-display text-lg font-semibold text-ink'>
          {t('appAddressTitle')}
        </h2>
        <p className='text-sm leading-relaxed text-ink-muted'>
          {t('appAddressText')}
        </p>
        {address && (
          <div className='flex flex-wrap items-center gap-6'>
            <QrCode text={address} label={t('appAddressQrAlt', { address })} />
            <p className='min-w-0 flex-1 basis-48 text-sm font-medium break-all text-ink select-all'>
              {address}
            </p>
          </div>
        )}
      </Card>
    </main>
  )
}
