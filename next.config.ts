import type { NextConfig } from 'next'

import { OLD_MEMBER_LINKS } from './utils/memberLinks'

// Two builds from one `app/` folder (docs/architecture.md, "Two builds"):
// the web version, and with BUILD_TARGET=app the static files the desktop and
// mobile app loads. A route file named `*.cloud.ts(x)` exists only on the web,
// `*.app.ts(x)` only in the app, a plain one in both.
const isApp = process.env.BUILD_TARGET === 'app'

const appConfig: NextConfig = {
  output: 'export',
  pageExtensions: ['app.tsx', 'app.ts', 'tsx', 'ts'],
  // No server to resize pictures.
  images: { unoptimized: true }
}

const cloudConfig: NextConfig = {
  output: process.env.BUILD_STANDALONE === '1' ? 'standalone' : undefined,
  pageExtensions: ['cloud.tsx', 'cloud.ts', 'tsx', 'ts'],
  // /setup and the upgrade server actions read the SQL files at runtime;
  // file tracing cannot see fs reads with computed paths, so the standalone
  // output (Docker image) would ship without them.
  outputFileTracingIncludes: {
    '/setup': ['./docs/schema.sql', './docs/migrations/*.sql'],
    '/dashboard/upgrade': ['./docs/schema.sql', './docs/migrations/*.sql']
  },
  // A member's page and edit form are /dashboard/members/detail?id= and /edit?id=;
  // links saved or shared before that keep working.
  async redirects() {
    return OLD_MEMBER_LINKS.map((link) => ({ ...link, permanent: false }))
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains'
          }
        ]
      }
    ]
  }
}

export default isApp ? appConfig : cloudConfig
