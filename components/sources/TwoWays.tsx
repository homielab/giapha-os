'use client'

import AppDownloads from '@/components/sources/AppDownloads'
import SourceComparison from '@/components/sources/SourceComparison'
import { useI18n } from '@/lib/i18n/useI18n'

/**
 * The web's explanation of the two ways to use the product, the app and the web: what each
 * is, where to get the app, the comparison and the promise about data.
 */
export default function TwoWays() {
  const { t } = useI18n()
  return (
    <div className='space-y-6'>
      <section className='space-y-2'>
        <h2 className='font-display text-heading font-semibold text-ink'>
          {t('twoWaysTitle')}
        </h2>
        <p className='text-sm leading-relaxed text-ink-muted'>
          {t('twoWaysText', { devices: t('appDevices') })}
        </p>
      </section>
      <AppDownloads />
      <SourceComparison view='web' />
    </div>
  )
}
