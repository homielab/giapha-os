'use client'

import { useEffect } from 'react'

import { globalErrorMessages } from '@/lib/i18n/globalErrorMessages'
import { getLocale } from '@/lib/i18n/locales'

// Replaces the root layout when it fails, so it brings its own <html>, reads
// the locale from the cookie itself and uses plain styles (no provider, no
// global CSS guarantees). Colours are the Vietnam UI light token hex values
// (node_modules/@homielab/vui/dist/tokens.css).
export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const cookie = /(?:^|; )locale=([^;]*)/.exec(
    typeof document === 'undefined' ? '' : document.cookie
  )
  const locale = getLocale(cookie ? decodeURIComponent(cookie[1]) : undefined)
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
            "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
          lineHeight: 1.5,
          background: '#e4e9df',
          color: '#1e211b'
        }}>
        <main
          style={{
            maxWidth: 420,
            textAlign: 'center',
            background: '#f4f6f0',
            border: '1px solid #c5cebd',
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
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href='/'
              style={{
                padding: '10px 16px',
                borderRadius: 8,
                border: '1px solid #c5cebd',
                background: '#f4f6f0',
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
