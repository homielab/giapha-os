'use client'

import { PRIVACY_URL, PROMISES } from '@/components/sources/SourceComparison'
import { useI18n } from '@/lib/i18n/useI18n'

/**
 * What the About page says about the family's data. On the web: the installation is
 * self-hosted, on the family's own Supabase account. In the app: the data is in a folder on
 * the device, and the app's promise (the same as on its start screen and in PRIVACY.md).
 */
export default function AboutPrivacy({ inApp }: { inApp: boolean }) {
  const { t } = useI18n()
  if (inApp) {
    return (
      <div className='rounded-lg bg-fill p-6 text-sm leading-relaxed'>
        <p className='mb-4 inline-block rounded-md bg-raised px-3 py-2 font-medium text-ink'>
          {t('aboutLocalData')}
        </p>
        <ul className='list-disc space-y-4 pl-5 text-ink-muted'>
          {PROMISES.map((promise) => (
            <li key={promise}>{t(promise)}</li>
          ))}
        </ul>
        <a
          href={PRIVACY_URL}
          target='_blank'
          rel='noreferrer'
          className='mt-4 inline-block font-medium text-primary hover:underline'>
          {t('promiseLink')}
        </a>
      </div>
    )
  }
  return (
    <div className='rounded-lg bg-fill p-6 text-sm leading-relaxed'>
      <p className='mb-4 inline-block rounded-md bg-raised px-3 py-2 font-medium text-ink'>
        {t('sourceOnly')}
      </p>

      <ul className='list-disc space-y-4 pl-5 text-ink-muted'>
        <li>
          <strong className='font-medium text-ink'>
            {t('selfHostedTitle')}
          </strong>{' '}
          {t('selfHostedText')}
        </li>
        <li>
          <strong className='font-medium text-ink'>{t('noDataTitle')}</strong>{' '}
          {t('noDataText')}
        </li>
        <li>
          <strong className='font-medium text-ink'>
            {t('dataControlTitle')}
          </strong>{' '}
          {t('dataControlText')}
        </li>
        <li>
          <strong className='font-medium text-ink'>{t('demoTitle')}</strong>{' '}
          {t('demoText')}
        </li>
      </ul>
    </div>
  )
}
