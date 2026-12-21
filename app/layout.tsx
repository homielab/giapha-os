import type { Metadata, Viewport } from 'next'
import { Alegreya, Be_Vietnam_Pro } from 'next/font/google'

import MotionProvider from '@/components/MotionProvider'
import { THEME_INIT_SCRIPT } from '@/components/ui/vui'
import { I18nProvider } from '@/lib/i18n/I18nProvider'
import { getMessages } from '@/lib/i18n/messages'
import { getServerLocale, getServerTranslations } from '@/lib/i18n/server'
import { MANIFEST_THEME_COLOR, MANIFEST_THEME_COLOR_DARK } from '@/lib/manifest'
import { rootMetadata } from '@/lib/metadata'

import './globals.css'

// Vietnam UI fonts: Be Vietnam Pro for UI text, Alegreya for headings.
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam-pro'
})
const alegreya = Alegreya({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-alegreya'
})

export const viewport: Viewport = {
  // Canvas colour of each theme, for the mobile browser chrome.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: MANIFEST_THEME_COLOR },
    { media: '(prefers-color-scheme: dark)', color: MANIFEST_THEME_COLOR_DARK }
  ]
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getServerTranslations()
  return rootMetadata({
    description: t('landingDescription'),
    locale
  })
}

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getServerLocale()

  return (
    // The inline script sets data-theme before paint, so the html attributes
    // differ from the server render on purpose.
    <html
      lang={locale}
      className={`${beVietnamPro.variable} ${alegreya.variable}`}
      suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className='relative font-sans antialiased'>
        <MotionProvider>
          <I18nProvider initialLocale={locale} messages={getMessages(locale)}>
            {children}
          </I18nProvider>
        </MotionProvider>
      </body>
    </html>
  )
}
