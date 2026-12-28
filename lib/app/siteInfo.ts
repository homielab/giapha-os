import { parseSiteOrigin } from '@/lib/siteUrl'

// What a family's site says about itself to the app before anyone signs in
// (`GET /api/app/connect` of the web version).

export interface SiteInfo {
  /** The site's address: its origin, nothing after it. */
  site: string
  name: string
  supabaseUrl: string
  publishableKey: string
  /** The newest migration of its database; `null` when the site could not say. */
  schemaVersion: string | null
}

/**
 * `unreachable`: no answer (no network, wrong address). `not_a_site`: something answered,
 * but not a family tree this app can talk to: another website, or one too old to have the
 * route.
 */
export type SiteInfoFailure = 'unreachable' | 'not_a_site'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/** A web address the app may talk to: https, or http on this very device. */
function safeOrigin(value: string): string | null {
  const origin = parseSiteOrigin(value)
  if (!origin) return null
  const url = new URL(origin)
  if (url.protocol === 'https:') return origin
  return LOCAL_HOSTS.has(url.hostname) ? origin : null
}

/**
 * The site a typed, pasted or scanned address names, or `null`. A bare host gets https;
 * a path is dropped. Plain http is refused except on this device: a site read over it
 * could be replaced on the way by one that collects passwords.
 */
export const parseSiteAddress = (input: string): string | null =>
  safeOrigin(input)

/** The answer of the site, checked; anything else is not a family tree. */
export function parseSiteInfo(site: string, body: unknown): SiteInfo | null {
  if (typeof body !== 'object' || body === null) return null
  const { name, supabaseUrl, publishableKey, schemaVersion } = body as Record<
    string,
    unknown
  >
  if (typeof supabaseUrl !== 'string' || typeof publishableKey !== 'string') {
    return null
  }
  const dataOrigin = safeOrigin(supabaseUrl)
  if (!dataOrigin || !publishableKey.trim()) return null
  return {
    site,
    name: typeof name === 'string' && name.trim() ? name.trim() : site,
    supabaseUrl: dataOrigin,
    publishableKey,
    schemaVersion:
      typeof schemaVersion === 'string' && schemaVersion ? schemaVersion : null
  }
}

/** Asks the site at `site` (from `parseSiteAddress`) how to reach its data. */
export async function fetchSiteInfo(
  site: string,
  fetcher: typeof fetch = fetch
): Promise<{ info: SiteInfo } | { failure: SiteInfoFailure }> {
  let response: Response
  try {
    response = await fetcher(`${site}/api/app/connect`, {
      // Nothing of this device goes along: no cookie, no referrer.
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000)
    })
  } catch {
    return { failure: 'unreachable' }
  }
  if (!response.ok) return { failure: 'not_a_site' }
  let body: unknown
  try {
    body = await response.json()
  } catch {
    return { failure: 'not_a_site' }
  }
  const info = parseSiteInfo(site, body)
  return info ? { info } : { failure: 'not_a_site' }
}

/** The host a member's password and the family's data go to, as shown before sign-in. */
export const dataHost = (info: Pick<SiteInfo, 'supabaseUrl'>) =>
  new URL(info.supabaseUrl).host
