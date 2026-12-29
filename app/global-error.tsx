'use client'

import { useEffect } from 'react'

import { globalErrorMessages } from '@/lib/i18n/globalErrorMessages'
import { defaultLocale, getLocale, type Locale } from '@/lib/i18n/locales'
import { readLocalLocale } from '@/lib/i18n/localLocale'

// The language without a provider: the web's cookie, the app's setting on the device.
function currentLocale(): Locale {
  if (typeof document === 'undefined') return defaultLocale
  const cookie = /(?:^|; )locale=([^;]*)/.exec(document.cookie)
  return cookie ? getLocale(decodeURIComponent(cookie[1])) : readLocalLocale()
}

// Replaces the root layout when it fails, so it brings its own <html>, reads
// the locale itself and uses plain styles (no provider, no
// global CSS guarantees). Colours are the Vietnam UI light token hex values
// (node_modules/@homielab/vui/dist/tokens.css).
export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const locale = currentLocale()
  const messages = globalErrorMessages[locale]

  useEffect(() => {
    console.error('Global error:', error)
  }, [error])

  return (
    <html lang={locale}>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
          fontFamily:
            "'Vietnam UI Sans', 'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
          lineHeight: 1.5,
          background: '#ecefe8',
          color: '#1e211b'
        }}>
        <main
          style={{
            maxWidth: 420,
            textAlign: 'center',
            background: '#fdfdfc',
            border: '1px solid #aab5a1',
            borderRadius: 16,
            padding: 32
          }}>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 600,
              lineHeight: 1.2,
              marginTop: 0,
              marginBottom: 8
            }}>
            {messages.globalErrorTitle}
          </h1>
          <p style={{ fontSize: 14, color: '#4b5346' }}>
            {messages.globalErrorDescription}
          </p>
          <div
            style={{
              marginTop: 24,
              display: 'flex',
              gap: 12,
              justifyContent: 'center'
            }}>
            <button
              type='button'
              onClick={reset}
              style={{
                padding: '10px 16px',
                borderRadius: 8,
                border: '1px solid transparent',
                background: '#a8231a',
                color: '#fbf3ea',
                font: 'inherit',
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer'
              }}>
              {messages.tryAgain}
            </button>
            {/* A plain link: the router may be what failed. */}
            <a
              href='/'
              style={{
                padding: '10px 16px',
                borderRadius: 8,
                border: '1px solid #aab5a1',
                background: '#fdfdfc',
                color: '#1e211b',
                fontSize: 14,
                fontWeight: 600,
                textDecoration: 'none'
              }}>
              {messages.home}
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
