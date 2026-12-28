import { getGalleryStoragePath } from '@/core/gallery/galleryPath'
import { isValidSolarDate } from '@/core/lunar/lunarCalendar'
import { getAvatarStoragePath } from '@/core/members/avatar'
import { isUuid } from '@/core/uuid'
import { isSafeZipName } from '@/utils/zipArchive'

// The photos of a backup since version 8: the gallery rows travel in the JSON, the files
// (avatars and gallery) beside it in the ZIP, named `<bucket>/<path in the bucket>`.

/** A gallery photo without its file. Who added it is not kept: accounts are not in a backup. */
export interface GalleryItemExport {
  id: string
  title: string
  description: string | null
  /** The path of the file in the gallery bucket. */
  image_url: string
  event_date: string | null
  hall_id: string | null
  created_at?: string
}

export const MAX_GALLERY_ITEMS = 20000

export type PhotoBucket = 'avatars' | 'gallery'

/** A stored photo file. */
export interface PhotoRef {
  bucket: PhotoBucket
  path: string
}

/** The name of a photo file inside the ZIP, and in the lists shown to the user. */
export const photoName = (ref: PhotoRef) => `${ref.bucket}/${ref.path}`

function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const [year, month, day] = value.split('-').map(Number)
  return isValidSolarDate(year, month, day)
}

/** A stored or imported gallery row as an export row; null when it cannot be one. */
export function toGalleryItemExport(value: unknown): GalleryItemExport | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (typeof row.id !== 'string' || !isUuid(row.id)) return null
  if (typeof row.image_url !== 'string') return null
  const path = getGalleryStoragePath(row.image_url)
  if (!isSafeZipName(path)) return null
  const title = row.title ?? ''
  const description = row.description ?? null
  // The gallery sets no length limit on either, so none is set here.
  if (typeof title !== 'string') return null
  if (description !== null && typeof description !== 'string') return null
  return {
    id: row.id,
    title,
    description,
    image_url: path,
    event_date: isDay(row.event_date) ? row.event_date : null,
    hall_id:
      typeof row.hall_id === 'string' && isUuid(row.hall_id)
        ? row.hall_id
        : null,
    ...(typeof row.created_at === 'string' && !isNaN(Date.parse(row.created_at))
      ? { created_at: row.created_at }
      : {})
  }
}

/** True when the gallery rows of an import file can be restored (or it has none). */
export function areValidGalleryItems(payload: Record<string, unknown>) {
  const items = payload.gallery_items
  if (items === undefined) return true
  if (!Array.isArray(items) || items.length > MAX_GALLERY_ITEMS) return false
  const ids = new Set<string>()
  for (const item of items) {
    const row = toGalleryItemExport(item)
    if (!row || ids.has(row.id)) return false
    ids.add(row.id)
  }
  return true
}

/**
 * The photo files a backup refers to, each once: the avatars of its members, then the
 * gallery photos. Values that are not a file of a bucket are left out.
 */
export function photosOf(payload: {
  persons?: readonly { avatar_url?: string | null }[]
  gallery_items?: readonly unknown[]
}): PhotoRef[] {
  const seen = new Set<string>()
  const refs: PhotoRef[] = []
  const add = (bucket: PhotoBucket, path: string | null) => {
    if (!path || !isSafeZipName(path)) return
    const ref = { bucket, path }
    if (seen.has(photoName(ref))) return
    seen.add(photoName(ref))
    refs.push(ref)
  }
  for (const person of payload.persons ?? [])
    add('avatars', getAvatarStoragePath(person?.avatar_url))
  for (const item of payload.gallery_items ?? [])
    add('gallery', toGalleryItemExport(item)?.image_url ?? null)
  return refs
}
