import type { TranslationValues } from '@/lib/i18n/interpolate'
import type { TranslationKey } from '@/lib/i18n/messages'

/** "Đã ly hôn", with the year when it is known. */
export function divorceLabel(
  year: number | null | undefined,
  t: (key: TranslationKey, values?: TranslationValues) => string
): string {
  return year == null ? t('divorced') : t('divorcedInYear', { year })
}
