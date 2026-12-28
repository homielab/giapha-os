import { NextResponse } from 'next/server'

import { getConnector } from '@/connectors/cloud/serverConnector'
import { getAvatarStoragePath } from '@/core/members/avatar'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const requestedPath = new URL(request.url).searchParams.get('path')
  const path = getAvatarStoragePath(requestedPath)

  if (!path || path.length > 512 || path.includes('..')) {
    return new NextResponse('Invalid avatar path', { status: 400 })
  }

  const connector = await getConnector()
  const session = await connector.session.current()
  if (!session) return new NextResponse('Unauthorized', { status: 401 })
  if (!session.profile?.is_active) {
    return new NextResponse('Forbidden', { status: 403 })
  }

  const data = await connector.files.download('avatars', path).catch(() => null)
  if (!data) return new NextResponse('Not found', { status: 404 })

  if (!data.type.startsWith('image/')) {
    return new NextResponse('Unsupported avatar type', { status: 415 })
  }

  return new NextResponse(data, {
    headers: {
      'Cache-Control': 'private, max-age=300',
      'Content-Type': data.type,
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff'
    }
  })
}
