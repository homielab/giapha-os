'use client'

import { Languages } from 'lucide-react'

import { locales } from '@/lib/i18n/locales'
import { useI18n } from '@/lib/i18n/useI18n'

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n()

  return (
    <label className='inline-flex items-center gap-2'>
      <Languages
        className='hidden size-4 text-ink-muted sm:block'
        aria-hidden='true'
      />
      <span className='sr-only'>{t('language')}</span>
      <span className='vui-select-wrap'>
        <select
          aria-label={t('language')}
          value={locale}
          onChange={(event) =>
            setLocale(event.target.value as (typeof locales)[number])
          }
          className='vui-select'>
          <option value='vi'>{t('vietnamese')}</option>
          <option value='en'>{t('english')}</option>
        </select>
      </span>
    </label>
  )
}
