'use client'

import { Card } from '@homielab/vui-react/card'
import { DownloadIcon } from '@homielab/vui-react/icons'
import { Tag } from '@homielab/vui-react/tag'

import { appDownloads, type AppPlatform, type AppStore } from '@/lib/appLinks'
import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'

/** Product names: the same in every language. */
export const PLATFORM_NAMES: Record<AppPlatform, string> = {
  windows: 'Windows',
  mac: 'Mac',
  ios: 'iPhone, iPad',
  android: 'Android'
}

export const STORE_LABELS: Record<AppStore, TranslationKey> = {
  microsoftStore: 'appFromMicrosoftStore',
  githubRelease: 'appFromGithub'
}

/**
 * Where to get the app, platform by platform. A platform without a download address shows
 * "coming soon" instead of a link.
 */
export default function AppDownloads() {
  const { t } = useI18n()
  return (
    <Card role='none' className='*:gap-3 *:p-5 sm:*:p-6'>
      <h2 className='flex items-center gap-2 font-display text-lg font-semibold text-ink'>
        <DownloadIcon className='size-5 text-primary' aria-hidden='true' />
        {t('appGetTitle')}
      </h2>
      <ul className='divide-y divide-line'>
        {appDownloads().map(({ platform, links }) => (
          <li
            key={platform}
            className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm'>
            <span className='font-medium text-ink'>
              {PLATFORM_NAMES[platform]}
            </span>
            {links.length > 0 ? (
              <span className='flex flex-wrap items-center gap-x-4 gap-y-1'>
                {links.map(({ store, href }) => (
                  <a
                    key={store}
                    href={href}
                    target='_blank'
                    rel='noreferrer'
                    className='font-medium text-primary hover:underline'>
                    {t(STORE_LABELS[store])}
                  </a>
                ))}
              </span>
            ) : (
              <Tag tone='info'>{t('comingSoon')}</Tag>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}
