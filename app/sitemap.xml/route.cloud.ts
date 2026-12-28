import config from '@/app/config'
import { sitemapXml } from '@/lib/siteFiles'

// Read SITE_NAME / APP_URL at request time: a Docker image is built without them.
export const dynamic = 'force-dynamic'

export function GET() {
  return new Response(sitemapXml(config.siteUrl), {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=0, must-revalidate'
    }
  })
}
