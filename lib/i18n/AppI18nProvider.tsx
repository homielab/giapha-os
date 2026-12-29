'use client'

import { VuiProvider } from '@homielab/vui-react/locale'
import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'

import { translateWith } from './interpolate'
import { defaultLocale } from './locales'
import {
  readLocalLocale,
  storeLocalLocale,
  subscribeLocalLocale
} from './localLocale'
import { messages } from './messages'
import { I18nContext, type I18nContextValue } from './useI18n'

/**
 * The app's `I18nProvider`: its pages are built once, so it carries both dictionaries and
 * takes the language from the device (`localLocale.ts`). The built page is in the default
 * language; the browser switches right after it starts.
 */
export function AppI18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocalLocale,
    readLocalLocale,
    () => defaultLocale
  )

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      messages: messages[locale],
      setLocale: storeLocalLocale,
      t: (key, values) => translateWith(messages[locale], locale, key, values)
    }),
    [locale]
  )

  return (
    <I18nContext.Provider value={value}>
      {/* The words the Vietnam UI components write by themselves */}
      <VuiProvider locale={locale}>{children}</VuiProvider>
    </I18nContext.Provider>
  )
}
