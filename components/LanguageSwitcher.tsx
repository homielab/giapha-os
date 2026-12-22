'use client'

import { locales } from '@/lib/i18n/locales'
import { useI18n } from '@/lib/i18n/useI18n'

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n()

  return (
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
  )
}
