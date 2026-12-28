// The text of /robots.txt and /sitemap.xml of the web version.

/** Everything behind the sign-in, and the pages that are no use to a search engine. */
const DISALLOWED = [
  '/dashboard',
  '/api',
  '/setup',
  '/auth',
  '/missing-db-config'
]

/** Only the public pages; everything else needs a signed-in member. */
const PUBLIC_PATHS = ['/', '/about', '/login']

export function robotsTxt(siteUrl: string) {
  return [
    'User-Agent: *',
    'Allow: /',
    ...DISALLOWED.map((path) => `Disallow: ${path}`),
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    ''
  ].join('\n')
}

export function sitemapXml(siteUrl: string) {
  const escape = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...PUBLIC_PATHS.flatMap((path) => [
      '<url>',
      `<loc>${escape(siteUrl + (path === '/' ? '' : path))}</loc>`,
      '<changefreq>monthly</changefreq>',
      `<priority>${path === '/' ? 1 : 0.5}</priority>`,
      '</url>'
    ]),
    '</urlset>',
    ''
  ].join('\n')
}
