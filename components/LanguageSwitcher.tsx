'use client'

import { Languages } from 'lucide-react'

import { locales } from '@/lib/i18n/locales'
import { useI18n } from '@/lib/i18n/useI18n'

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n()

  return (
    <label className='inline-flex items-center gap-2 rounded-full border border-line bg-raised/70 px-3 py-2 text-sm font-medium text-ink-muted'>
      <Languages className='size-4 text-ink-muted' aria-hidden='true' />
      <span className='sr-only'>{t('language')}</span>
      <select
        aria-label={t('language')}
        value={locale}
        onChange={(event) =>
          setLocale(event.target.value as (typeof locales)[number])
        }
        className='cursor-pointer bg-transparent text-sm font-medium text-ink outline-none'>
        <option value='vi'>{t('vietnamese')}</option>
        <option value='en'>{t('english')}</option>
      </select>
    </label>
  )
}
