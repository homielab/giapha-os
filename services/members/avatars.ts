import type { Connector, FileStore } from '@/connectors'
import {
  getAvatarStoragePath,
  NO_SIGNED_AVATAR_URLS,
  type SignedAvatarUrls
} from '@/core/members/avatar'
import { personsRepository } from '@/repositories'

const AVATAR_BUCKET = 'avatars'

/** A stored avatar and the row's `updated_at`, which changes with the photo. */
export interface AvatarRef {
  avatar_url?: string | null
  updated_at?: string | null
}

/**
 * The addresses of the avatars of a page, asked for at once instead of one `/api/avatar`
 * round trip per photo. The data source decides who may see them; on the server, call it
 * only after checking that the user's profile is active, because Supabase hands a signed
 * URL out again without asking storage, until the avatar's `updated_at` changes. Values
 * that are not a path of the avatars bucket are dropped. Never throws: an avatar without
 * an address, and all of them when the request fails, fall back to `/api/avatar`.
 */
export async function signAvatarUrls(
  files: FileStore,
  avatars: Iterable<AvatarRef>
): Promise<SignedAvatarUrls> {
  const refs = []
  for (const avatar of avatars) {
    const path = getAvatarStoragePath(avatar.avatar_url)
    if (path) refs.push({ path, version: avatar.updated_at })
  }
  if (refs.length === 0) return NO_SIGNED_AVATAR_URLS

  try {
    return await files.urls(AVATAR_BUCKET, refs)
  } catch (err) {
    console.error('Cannot sign avatar URLs:', err)
    return NO_SIGNED_AVATAR_URLS
  }
}

/**
 * The same for a part of a screen that no loader signed for, such as a person picker. It
 * never asks below addresses a screen already holds. Otherwise it asks where a photo would
 * have no address (the data source has no `/api/avatar` route: the app), and, with
 * `wholeList`, also where the route exists: a list of members long enough that one request
 * for all of them beats one `/api/avatar` request per row shown.
 */
export async function signAvatarUrlsWhereNeeded(
  files: FileStore,
  avatars: Iterable<AvatarRef>,
  screen: { avatarRoute: boolean; inProvider: boolean; wholeList?: boolean }
): Promise<SignedAvatarUrls> {
  if (screen.inProvider) return NO_SIGNED_AVATAR_URLS
  if (screen.avatarRoute && !screen.wholeList) return NO_SIGNED_AVATAR_URLS
  return signAvatarUrls(files, avatars)
}

/**
 * Removes the avatar file of a member that was merged away, once the merge has committed.
 * The merge only moves the row reference: when the kept member had a photo of their own,
 * the dropped member's file is left in the avatars bucket with nothing pointing to it.
 *
 * The file is only removed when it lives in the avatars bucket (see `getAvatarStoragePath`)
 * and no remaining member still references its path, which covers the kept member taking
 * the photo over. Any error is logged and leaves the file in place; the merge itself has
 * already succeeded.
 */
export async function removeMergedAvatar(
  connector: Pick<Connector, 'gateway' | 'files'>,
  droppedAvatarUrl: string | null | undefined
): Promise<{ fileRemoved: boolean }> {
  const storagePath = getAvatarStoragePath(droppedAvatarUrl)
  if (!storagePath) return { fileRemoved: false }

  try {
    if (await personsRepository(connector.gateway).isAvatarUsed(storagePath)) {
      return { fileRemoved: false }
    }
    await connector.files.remove(AVATAR_BUCKET, [storagePath])
    return { fileRemoved: true }
  } catch (err) {
    console.error('Merged avatar file was not removed', storagePath, err)
    return { fileRemoved: false }
  }
}
