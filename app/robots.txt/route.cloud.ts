import config from '@/app/config'
import { robotsTxt } from '@/lib/siteFiles'

// Read SITE_NAME / APP_URL at request time: a Docker image is built without them.
export const dynamic = 'force-dynamic'

export function GET() {
  return new Response(robotsTxt(config.siteUrl), {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=0, must-revalidate'
    }
  })
}
