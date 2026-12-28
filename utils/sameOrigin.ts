/**
 * Whether a request was sent by a page of this site, for routes that act on the visitor's
 * session cookie. Browsers say so themselves in `Sec-Fetch-Site`; without it the `Origin`
 * header must name the host the request came to. Only the host is compared: behind a
 * proxy that ends TLS the server may see http where the browser used https. A request
 * with neither header is refused.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite) return fetchSite === 'same-origin'

  const origin = request.headers.get('origin')
  if (!origin) return false
  const host = request.headers.get('host') ?? new URL(request.url).host
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}
