import { THEME_INIT_SCRIPT } from '@homielab/vui-react/vui'
import { Alegreya } from 'next/font/google'
import localFont from 'next/font/local'

import MotionProvider from '@/components/layout/MotionProvider'
import type { Locale } from '@/lib/i18n/locales'
import { TEXT_SIZE_INIT_SCRIPT } from '@/utils/textSize'

import './globals.css'

// Vietnam UI fonts: Vietnam UI Sans for UI text, Alegreya for headings. The italic file is
// left out: every page would preload its 68 KB for a few lines that browsers slant themselves.
const vietnamUiSans = localFont({
  src: '../node_modules/@homielab/vietnam-ui-sans/fonts/web/files/vietnam-ui-sans.woff2',
  weight: '100 900',
  variable: '--font-vietnam-ui-sans'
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
      className={`${vietnamUiSans.variable} ${alegreya.variable}`}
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
