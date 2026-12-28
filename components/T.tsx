'use client'

import type { TranslationValues } from '@/lib/i18n/interpolate'
import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'

/**
 * A text in the reader's language, for a page that is not a client component itself: the
 * app's pages are built once and choose the language in the browser.
 */
export default function T({
  k,
  values
}: {
  k: TranslationKey
  values?: TranslationValues
}) {
  return useI18n().t(k, values)
}
