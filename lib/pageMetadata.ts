import type { Metadata } from 'next'

import { IS_APP_BUILD } from '@/lib/buildTarget'
import type { TranslationKey } from '@/lib/i18n/messages'
import { getServerTranslations } from '@/lib/i18n/server'
import { PAGE_TITLES, type TitledPage } from '@/lib/pageTitles'

/**
 * A page's `generateMetadata`: its title from `PAGE_TITLES`, in the visitor's language.
 * The app's pages are built once for every language, so there the title is left to the
 * browser (`lib/app/AppTitle.tsx`).
 */
export function pageMetadata(
  page: TitledPage,
  { description }: { description?: TranslationKey } = {}
) {
  return async (): Promise<Metadata> => {
    if (IS_APP_BUILD) return {}
    const { t } = await getServerTranslations()
    return {
      title: t(PAGE_TITLES[page]),
      ...(description ? { description: t(description) } : {})
    }
  }
}
