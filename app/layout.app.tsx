import type { Viewport } from 'next'

import config from '@/app/config'
import UpdateNotice from '@/components/layout/UpdateNotice'
import AppTitle from '@/lib/app/AppTitle'
import WebLinks from '@/lib/app/WebLinks'
import { AppI18nProvider } from '@/lib/i18n/AppI18nProvider'
import { defaultLocale } from '@/lib/i18n/locales'
import { MANIFEST_THEME_COLOR, MANIFEST_THEME_COLOR_DARK } from '@/lib/manifest'

import RootDocument from './RootDocument'

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: MANIFEST_THEME_COLOR },
    { media: '(prefers-color-scheme: dark)', color: MANIFEST_THEME_COLOR_DARK }
  ]
}

// The app's root layout: built once, so the language and each page's title are chosen in
// the browser (`AppTitle` renders the only `<title>`).
export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <RootDocument lang={defaultLocale}>
      <AppI18nProvider>
        <AppTitle siteName={config.siteName} />
        <WebLinks />
        <UpdateNotice />
        {children}
      </AppI18nProvider>
    </RootDocument>
  )
}
