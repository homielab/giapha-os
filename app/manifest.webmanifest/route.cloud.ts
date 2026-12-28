import { buildWebManifest } from '@/lib/manifest'

// Read SITE_NAME / APP_URL at request time: a Docker image is built without them.
export const dynamic = 'force-dynamic'

export function GET() {
  return new Response(JSON.stringify(buildWebManifest()), {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=0, must-revalidate'
    }
  })
}
