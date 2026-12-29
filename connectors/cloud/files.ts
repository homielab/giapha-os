import type { SupabaseClient } from '@supabase/supabase-js'

import { AVATAR_SIGNED_URL_TTL_SECONDS } from '@/core/members/avatar'

import { ConnectorError } from '../errors'
import type { FileRef, FileStore, FileUrls } from '../types'
import { toConnectorError } from './errors'

// Paths per createSignedUrls request; a normal family tree fits in one.
const SIGN_BATCH_SIZE = 1000

// A cached URL is handed out again only while at least this much of its
// lifetime is left, so every page gets URLs that stay valid for hours.
export const SIGNED_URL_REUSE_MIN_REMAINING_MS = 12 * 60 * 60 * 1000

/** How long the signed URLs of the `gallery` bucket (and any other without a rule) live. */
export const SIGNED_URL_TTL_SECONDS = 60 * 60

// Upper bound of the cache (about 300 bytes per entry).
const MAX_CACHED_URLS = 20_000

interface Signing {
  ttlSeconds: number
  /** Hand a signed URL out again while this much of its life is left; 0: sign every time. */
  reuseMs: number
}

// Avatars are on every page: their URLs live a day and are reused for the first half, so
// the browser can cache the images. Gallery pages re-sign themselves before the hour ends.
const SIGNING: Record<string, Signing> = {
  avatars: {
    ttlSeconds: AVATAR_SIGNED_URL_TTL_SECONDS,
    reuseMs: SIGNED_URL_REUSE_MIN_REMAINING_MS
  }
}
const DEFAULT_SIGNING: Signing = {
  ttlSeconds: SIGNED_URL_TTL_SECONDS,
  reuseMs: 0
}

// A gallery photo gets a new unique name on every upload, so it is a plain insert, which
// needs only the INSERT policy of its bucket; replacing also needs SELECT and UPDATE.
const NEVER_REPLACED = new Set(['gallery'])

interface CachedUrl {
  url: string
  expiresAt: number
}

// Signed URLs by bucket + path + version. Supabase puts the signing time in every token, so
// signing again gives a new URL the browser has never cached; reusing the URL lets it keep
// the image across page loads. The cache is shared by all users of this server process:
// callers check that the user is active first (the same rule as storage RLS), and an
// active user may view every avatar anyway.
const cache = new Map<string, CachedUrl>()

function remember(key: string, entry: CachedUrl, now: number) {
  cache.delete(key)
  if (cache.size >= MAX_CACHED_URLS) {
    for (const [k, v] of cache) {
      if (v.expiresAt - now < SIGNED_URL_REUSE_MIN_REMAINING_MS) cache.delete(k)
    }
    // Still full: drop the oldest entries (Map keeps insertion order).
    for (const k of cache.keys()) {
      if (cache.size < MAX_CACHED_URLS) break
      cache.delete(k)
    }
  }
  cache.set(key, entry)
}

/** Empties the signed URL cache (tests). */
export function clearSignedUrlCache() {
  cache.clear()
}

/**
 * Files in Supabase Storage, as the signed-in user: storage row-level security decides what
 * they may read. On the server, ask for avatar URLs only after checking that the user's
 * profile is active, because a cached URL is returned without asking storage.
 */
export function createCloudFiles(
  client: SupabaseClient,
  clock: () => number = Date.now,
  scope = ''
): FileStore {
  // The app may hold several Supabase projects at once: their URLs never mix.
  const cacheKey = (bucket: string, file: FileRef) =>
    `${scope}\n${bucket}\n${file.path}\n${file.version ?? ''}`

  async function urls(
    bucket: string,
    files: readonly FileRef[]
  ): Promise<FileUrls> {
    const { ttlSeconds, reuseMs } = SIGNING[bucket] ?? DEFAULT_SIGNING
    const now = clock()
    // The first version seen of each path.
    const wanted = new Map<string, FileRef>()
    for (const file of files) {
      if (file.path && !wanted.has(file.path)) wanted.set(file.path, file)
    }

    const found: Record<string, string> = {}
    let expiresAt = Infinity
    const take = (path: string, entry: CachedUrl) => {
      found[path] = entry.url
      expiresAt = Math.min(expiresAt, entry.expiresAt)
    }

    const missing: string[] = []
    for (const [path, file] of wanted) {
      const cached = reuseMs > 0 && cache.get(cacheKey(bucket, file))
      if (cached && cached.expiresAt - now >= reuseMs) take(path, cached)
      else missing.push(path)
    }

    const batches: string[][] = []
    for (let i = 0; i < missing.length; i += SIGN_BATCH_SIZE) {
      batches.push(missing.slice(i, i + SIGN_BATCH_SIZE))
    }
    let results
    try {
      results = await Promise.all(
        batches.map((batch) =>
          client.storage.from(bucket).createSignedUrls(batch, ttlSeconds)
        )
      )
    } catch (err) {
      throw toConnectorError(err)
    }

    const signedExpiresAt = now + ttlSeconds * 1000
    let failure: unknown = null
    let answered = 0
    for (const { data, error } of results) {
      if (error) {
        console.error(`Cannot sign ${bucket} URLs:`, error.message)
        failure = error
        continue
      }
      answered++
      for (const entry of data ?? []) {
        if (entry.error) {
          console.error(`Cannot sign ${bucket} URL:`, entry.path, entry.error)
          continue
        }
        const file = entry.path ? wanted.get(entry.path) : undefined
        if (!file || !entry.signedUrl) continue
        const signed = { url: entry.signedUrl, expiresAt: signedExpiresAt }
        if (reuseMs > 0) remember(cacheKey(bucket, file), signed, now)
        take(file.path, signed)
      }
    }
    // Some requests failed: the files they held are left out. All of them failed and
    // nothing came from the cache: there is nothing to show, and the caller must know.
    if (failure && answered === 0 && Object.keys(found).length === 0) {
      throw toConnectorError(failure)
    }

    return {
      urls: found,
      expiresAt: Number.isFinite(expiresAt) ? expiresAt : signedExpiresAt
    }
  }

  return {
    async upload(bucket, path, file, { contentType }) {
      // supabase-js sends a Blob with the type the Blob itself has and ignores
      // `contentType`. A photo read from a zip has none, and the bucket refuses it.
      const body =
        file.type === contentType
          ? file
          : new Blob([file], { type: contentType })
      const { error } = await client.storage.from(bucket).upload(path, body, {
        upsert: !NEVER_REPLACED.has(bucket),
        contentType
      })
      if (error) throw toConnectorError(error)
    },
    async remove(bucket, paths) {
      const { error } = await client.storage.from(bucket).remove([...paths])
      if (error) throw toConnectorError(error)
    },
    urls,
    async download(bucket, path) {
      if (path.includes('..')) {
        throw new ConnectorError('invalid_query', `Not a file path: "${path}"`)
      }
      let result
      try {
        result = await client.storage.from(bucket).download(path)
      } catch (err) {
        throw toConnectorError(err)
      }
      return result.error ? null : (result.data ?? null)
    }
  }
}
