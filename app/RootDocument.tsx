import { Alegreya, Be_Vietnam_Pro } from 'next/font/google'

import MotionProvider from '@/components/layout/MotionProvider'
import { THEME_INIT_SCRIPT } from '@/components/ui/vui'
import type { Locale } from '@/lib/i18n/locales'
import { TEXT_SIZE_INIT_SCRIPT } from '@/utils/textSize'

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

/** `<html>` and `<body>` of both root layouts (`layout.cloud.tsx`, `layout.app.tsx`). */
export default function RootDocument({
  lang,
  children
}: Readonly<{
  lang: Locale
  children: React.ReactNode
}>) {
  return (
    // The inline scripts set data-theme and data-text-size before paint, so the
    // html attributes differ from the server render on purpose.
    <html
      lang={lang}
      className={`${beVietnamPro.variable} ${alegreya.variable}`}
      suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_INIT_SCRIPT }} />
      </head>
      <body className='relative font-sans antialiased'>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  )
}
