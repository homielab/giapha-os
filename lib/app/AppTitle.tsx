'use client'

import { usePathname } from 'next/navigation'

import { useI18n } from '@/lib/i18n/useI18n'
import { pageTitleKey } from '@/lib/pageTitles'

/**
 * The title of the page in the app, where no server renders it per request
 * (`lib/pageTitles.ts`). React moves the element to `<head>`; the root layout sets no title
 * of its own, so this is the only one.
 */
export default function AppTitle({ siteName }: { siteName: string }) {
  const pathname = usePathname()
  const { t } = useI18n()
  const key = pageTitleKey(pathname)

  return <title>{key ? `${t(key)} | ${siteName}` : siteName}</title>
}
