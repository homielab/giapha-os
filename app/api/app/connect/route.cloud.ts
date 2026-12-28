import { NextResponse } from 'next/server'

import config from '@/app/config'
import {
  APP_CORS_HEADERS,
  readSchemaVersion
} from '@/connectors/cloud/appAccess'
import { supabasePublishableKey, supabaseUrl } from '@/connectors/cloud/env'
import { publicClient } from '@/connectors/cloud/publicClient'

// What the app needs to connect to this family's site, asked before anyone signs in:
// where its Supabase is, the publishable key, the site's name and the newest migration of
// its database. Public on purpose, and readable from any origin: every value is already
// in the pages this site serves, and none of them opens the data (accounts and the
// database's own rules do that).
export const dynamic = 'force-dynamic'

const headers = { ...APP_CORS_HEADERS, 'Cache-Control': 'no-store' }

export async function GET() {
  const url = supabaseUrl()
  const key = supabasePublishableKey()
  if (!url || !key) {
    return NextResponse.json(
      { error: 'not_configured' },
      { status: 503, headers }
    )
  }
  return NextResponse.json(
    {
      name: config.siteName,
      supabaseUrl: url,
      publishableKey: key,
      schemaVersion: await readSchemaVersion(publicClient())
    },
    { headers }
  )
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: APP_CORS_HEADERS })
}
