import type { GalleryItem } from '@/core/types'

export const GALLERY_PAGE_SIZE = 24
// Re-sign a little before the URLs expire, so open tabs never show broken images.
export const GALLERY_RESIGN_AFTER_MS = 55 * 60 * 1000
// An image that fails sooner than this after signing is broken, not expired:
// re-signing would not help and would reload the page in a loop.
export const GALLERY_FRESH_URL_MS = 60 * 1000

/**
 * Whether the page should load its photos again for fresh signed URLs: once per
 * signing, when the URLs are about to expire or an image failed to load after
 * its URL had time to expire (a fresh URL that fails is broken; no loop).
 */
export function shouldResignGallery({
  signedAt,
  now,
  alreadyResigned,
  imageFailed = false
}: {
  signedAt: number
  now: number
  alreadyResigned: boolean
  imageFailed?: boolean
}) {
  if (alreadyResigned) return false
  const age = now - signedAt
  if (imageFailed) return age >= GALLERY_FRESH_URL_MS
  return age >= GALLERY_RESIGN_AFTER_MS
}

export const GALLERY_BUCKET = 'gallery'

/** Thrown when no address could be made for the photos (missing bucket, policy, Storage down). */
export class GallerySigningError extends Error {
  constructor(detail: string) {
    super(
      `Cannot sign gallery image URLs: ${detail}. Check that the Supabase Storage bucket "${GALLERY_BUCKET}" exists and that its policies match docs/schema.sql.`
    )
    this.name = 'GallerySigningError'
  }
}

export interface GalleryPage {
  items: GalleryItem[]
  page: number
  pageCount: number
  total: number
}

// Reads `?page=` (1-based). Anything that is not a positive integer is page 1.
export function parseGalleryPage(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value
  if (!raw || !/^\d+$/.test(raw)) return 1
  const page = Number(raw)
  return Number.isSafeInteger(page) && page > 0 ? page : 1
}

export function getGalleryPageCount(total: number) {
  return Math.max(1, Math.ceil(total / GALLERY_PAGE_SIZE))
}

/** Thrown when the database accepted the delete but removed no row (RLS). */
export class GalleryItemNotDeletedError extends Error {
  constructor() {
    super('Gallery item not deleted')
    this.name = 'GalleryItemNotDeletedError'
  }
}

export interface GalleryItemFields {
  title: string
  description: string | null
  event_date: string | null
}

/** Photos shown in the strip on a member's page. */
export const MEMBER_PHOTOS_SHOWN = 12
