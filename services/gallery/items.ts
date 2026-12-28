import type { Connector, FileStore } from '@/connectors'
import {
  GALLERY_BUCKET,
  GALLERY_PAGE_SIZE,
  GalleryItemNotDeletedError,
  GallerySigningError,
  getGalleryPageCount,
  MEMBER_PHOTOS_SHOWN,
  type GalleryItemFields,
  type GalleryPage
} from '@/core/gallery/gallery'
import { getGalleryStoragePath } from '@/core/gallery/galleryPath'
import { validateImageFile } from '@/core/gallery/imageUpload'
import type { GalleryItem } from '@/core/types'
import { galleryRepository, type GalleryItemRow } from '@/repositories'
import { GalleryItemNotUpdatedError } from '@/utils/writeErrors'

type Stored = Pick<GalleryItem, 'id' | 'image_url' | 'storage_path'>

/**
 * Gives gallery rows the address of their image, asked for in one request. A row whose
 * image has no address comes back with `image_error` set; when none could be made at all,
 * throws `GallerySigningError`.
 */
export async function signGalleryRows(
  files: FileStore,
  rows: readonly (GalleryItemRow | GalleryItem)[]
): Promise<GalleryItem[]> {
  const paths = rows.map((item) => getGalleryStoragePath(item.image_url))
  let urls: Record<string, string> = {}

  const wanted = [...new Set(paths.filter(Boolean))]
  if (wanted.length > 0) {
    try {
      ;({ urls } = await files.urls(
        GALLERY_BUCKET,
        wanted.map((path) => ({ path }))
      ))
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err)
      console.error('Cannot sign gallery URLs:', detail)
      throw new GallerySigningError(detail)
    }
  }

  return rows.map((item, index) => {
    const url = urls[paths[index]]
    return {
      ...item,
      image_url: url ?? '',
      image_error: !url,
      storage_path: paths[index]
    }
  })
}

/**
 * One page of the gallery with the addresses of its images. A page past the end falls back
 * to the last page. With a member, only the photos that member is tagged in.
 */
export async function loadGalleryPage(
  connector: Pick<Connector, 'queries' | 'files'>,
  requestedPage: number,
  personId?: string | null
): Promise<GalleryPage> {
  const load = (page: number) =>
    connector.queries.galleryPage({
      limit: GALLERY_PAGE_SIZE,
      offset: (page - 1) * GALLERY_PAGE_SIZE,
      personId: personId || undefined
    })

  let page = Math.max(1, Math.floor(requestedPage) || 1)
  let result = await load(page)
  if (result.rows.length === 0 && page > 1) {
    page = getGalleryPageCount(result.total)
    result = await load(page)
  }

  return {
    items: await signGalleryRows(connector.files, result.rows),
    page,
    pageCount: getGalleryPageCount(result.total),
    total: result.total
  }
}

/**
 * The newest photos a member is tagged in, with their addresses, plus how many there are.
 * Never throws: the strip is an extra on the member page, so any failure (no tag table yet,
 * signing) is logged and the strip is simply not shown.
 */
export async function loadMemberPhotos(
  connector: Pick<Connector, 'queries' | 'files'>,
  personId: string
): Promise<{ items: GalleryItem[]; total: number }> {
  try {
    const { items, total } = await loadGalleryPage(connector, 1, personId)
    return {
      items: items
        .filter((item) => item.image_url)
        .slice(0, MEMBER_PHOTOS_SHOWN),
      total
    }
  } catch (err) {
    console.error('Cannot load member photos:', err)
    return { items: [], total: 0 }
  }
}

/**
 * Removes one file of the gallery. Never throws: a failed removal only leaves an orphan
 * file, so it is logged and reported as `false`.
 */
export async function removeGalleryFile(
  files: FileStore,
  storagePath: string
): Promise<boolean> {
  try {
    await files.remove(GALLERY_BUCKET, [storagePath])
    return true
  } catch (err) {
    console.error('Gallery file was not removed', storagePath, err)
    return false
  }
}

/**
 * Removes a gallery file unless a photo still points at it. Never throws: a failed lookup
 * or removal is logged and reported as `false`; a file kept because it is in use also gives
 * `false`.
 */
async function removeUnusedGalleryFile(
  connector: Pick<Connector, 'gateway' | 'files'>,
  storagePath: string,
  logMessage: string
): Promise<boolean> {
  try {
    if (await galleryRepository(connector.gateway).isFileUsed(storagePath)) {
      return false
    }
  } catch (err) {
    console.error(logMessage, storagePath, err)
    return false
  }
  return removeGalleryFile(connector.files, storagePath)
}

/**
 * Deletes a gallery item: the row first, the stored file second. A delete the user may not
 * do removes no row and raises no error, so zero rows throw `GalleryItemNotDeletedError`
 * with the file left untouched. The file stays while another row still points at it (rows
 * created or imported by other means can share one). A failed file removal after the row
 * is gone only leaves an orphan file, so it is logged and reported as `fileRemoved: false`.
 */
export async function deleteGalleryItem(
  connector: Pick<Connector, 'gateway' | 'files'>,
  item: Stored
): Promise<{ fileRemoved: boolean }> {
  if (!(await galleryRepository(connector.gateway).remove(item.id))) {
    throw new GalleryItemNotDeletedError()
  }

  const storagePath = item.storage_path || getGalleryStoragePath(item.image_url)
  if (!storagePath) return { fileRemoved: true }

  return {
    fileRemoved: await removeUnusedGalleryFile(
      connector,
      storagePath,
      'Gallery file was not removed'
    )
  }
}

/**
 * Saves a gallery item (insert, or update when `initialData` is given) that points at
 * `imagePath`. `uploadedPath` is the file uploaded just now for this save, if any.
 *
 * - The database write fails: the freshly uploaded file is removed so it does not stay
 *   behind, then the error is rethrown.
 * - An update succeeds and replaced the image: the old file is removed, unless another row
 *   still points at it. A failed removal is only logged.
 *
 * Returns the id of the saved row (null if the database did not return it).
 *
 * Upload names are unique, so two rows normally never share a file; the lookup guards rows
 * that were created or imported by other means.
 */
export async function saveGalleryItem(
  connector: Pick<Connector, 'gateway' | 'files'>,
  options: {
    initialData?: Stored | null
    fields: GalleryItemFields
    imagePath: string
    uploadedPath?: string | null
    createdBy?: string | null
  }
): Promise<string | null> {
  const { initialData, fields, imagePath, uploadedPath, createdBy } = options
  const gallery = galleryRepository(connector.gateway)
  const itemData = { ...fields, image_url: imagePath }
  let savedId: string | null = initialData?.id ?? null

  try {
    if (initialData) {
      if (!(await gallery.update(initialData.id, itemData))) {
        throw new GalleryItemNotUpdatedError()
      }
    } else {
      savedId = await gallery.create({
        ...itemData,
        created_by: createdBy || null
      })
    }
  } catch (err) {
    if (uploadedPath) await removeGalleryFile(connector.files, uploadedPath)
    throw err
  }

  if (!initialData) return savedId
  const oldPath =
    initialData.storage_path || getGalleryStoragePath(initialData.image_url)
  if (!oldPath || oldPath === imagePath) return savedId

  await removeUnusedGalleryFile(
    connector,
    oldPath,
    'Old gallery file was not removed'
  )
  return savedId
}

/** Marks a photo as showing the hall, or not; false when no row was changed. */
export function setGalleryItemHall(
  connector: Pick<Connector, 'gateway'>,
  itemId: string,
  hallId: string | null
): Promise<boolean> {
  return galleryRepository(connector.gateway).update(itemId, {
    hall_id: hallId
  })
}

export class InvalidImageError extends Error {
  constructor(readonly reason: 'too-large' | 'unsupported-type') {
    super(`Invalid image: ${reason}`)
    this.name = 'InvalidImageError'
  }
}

/**
 * Stores a photo of the gallery under a new unique name and gives its path. Never throws:
 * a refused or failed upload is logged and returned as `error`.
 */
export async function uploadGalleryImage(
  files: FileStore,
  file: File
): Promise<{ path: string | null; error: Error | null }> {
  try {
    // Checked again here so no caller can send an invalid file to storage.
    const validation = await validateImageFile(file)
    if (!validation.ok) throw new InvalidImageError(validation.reason)

    // Unique name; the extension follows the detected image type, not the
    // name the user gave the file.
    const path = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}.${validation.extension}`
    await files.upload(GALLERY_BUCKET, path, file, {
      contentType: validation.type
    })
    return { path, error: null }
  } catch (error) {
    console.error('Error uploading image:', error)
    return { path: null, error: error as Error }
  }
}
