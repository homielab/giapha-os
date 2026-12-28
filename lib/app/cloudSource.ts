import type { OpenedCloudSource } from '@/connectors/cloud/sourceClient'

import { dropCloudSource, type CloudSource } from './cloudSources'
import { store } from './trees'

/**
 * The data of a connected family site. Loaded on demand: a tree on this device never
 * needs the Supabase client.
 */
export async function openCloud(
  source: CloudSource
): Promise<OpenedCloudSource> {
  const { openCloudSource } = await import('@/connectors/cloud/sourceClient')
  return openCloudSource(source)
}

/**
 * Tells the family's site that this account signed in, so its administrators are mailed
 * when it still waits for approval (the site keeps it to one mail). A failure never
 * blocks the sign-in.
 */
export async function notifyIfPending(
  source: CloudSource,
  opened: OpenedCloudSource,
  fetcher: typeof fetch = fetch
): Promise<void> {
  try {
    const token = await opened.accessToken()
    if (!token) return
    await fetcher(`${source.site}/api/account/pending`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(15_000)
    })
  } catch (error) {
    console.error('Could not tell the site about the sign-in:', error)
  }
}

/** Signs out of a site on this device and forgets it. The family's data is untouched. */
export async function forgetCloud(source: CloudSource) {
  const { sourceStorageKey } = await import('@/connectors/cloud/sourceClient')
  await (await openCloud(source)).close()
  store(sourceStorageKey(source.id), null)
  dropCloudSource(source.id)
}
