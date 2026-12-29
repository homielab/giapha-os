'use client'

import { Select } from '@homielab/vui-react/select'

import { locales } from '@/lib/i18n/locales'
import { useI18n } from '@/lib/i18n/useI18n'

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n()

  return (
    <Select
      label={t('language')}
      fieldClassName='[&>label]:sr-only'
      value={locale}
      onChange={(event) =>
        setLocale(event.target.value as (typeof locales)[number])
      }>
      <option value='vi'>{t('vietnamese')}</option>
      <option value='en'>{t('english')}</option>
    </Select>
  )
}
