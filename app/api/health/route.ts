import { NextResponse } from 'next/server'

import { checkHealth } from '@/connectors/cloud/health'
import packageJson from '@/package.json'

// Public on purpose (uptime monitors, the Vercel cron): it reveals only
// whether the app reaches its database, never data or error details.
export const dynamic = 'force-dynamic'

export async function GET() {
  const result = await checkHealth()
  return NextResponse.json(
    { ...result, version: packageJson.version },
    {
      status: result.status === 'ok' ? 200 : 503,
      headers: { 'Cache-Control': 'no-store' }
    }
  )
}
