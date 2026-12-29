import type { MetadataRoute } from 'next'

import config from '@/app/config'
import { messages } from '@/lib/i18n/messages'

// app/manifest.webmanifest/route.cloud.ts serves it at this fixed URL.
export const MANIFEST_PATH = '/manifest.webmanifest'

// Vietnam UI canvas (men ngọc light, sơn mài dark): the manifest needs hex,
// it cannot read CSS variables.
export const MANIFEST_THEME_COLOR = '#ecefe8'
export const MANIFEST_THEME_COLOR_DARK = '#0b0908'
export const MANIFEST_BACKGROUND_COLOR = '#ecefe8'
export const APPLE_TOUCH_ICON = '/apple-touch-icon.png'

export const MANIFEST_ICONS: MetadataRoute.Manifest['icons'] = [
  {
    src: '/android-chrome-192x192.png',
    sizes: '192x192',
    type: 'image/png',
    purpose: 'any'
  },
  {
    src: '/android-chrome-512x512.png',
    sizes: '512x512',
    type: 'image/png',
    purpose: 'any'
  }
]

/**
 * Web app manifest: lets a phone install the app on its home screen with the
 * family's site name instead of a blank label. No service worker, so the app
 * still needs a connection.
 */
export function buildWebManifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: config.siteName,
    short_name: config.shortName,
    description: messages.vi.landingDescription,
    lang: 'vi',
    dir: 'ltr',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: MANIFEST_BACKGROUND_COLOR,
    theme_color: MANIFEST_THEME_COLOR,
    icons: MANIFEST_ICONS
  }
}
