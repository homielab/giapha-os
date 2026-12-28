import type { Connector, FileStore } from '@/connectors'
import type { BackupArchive } from '@/core/backup/backupArchive'
import {
  photoName,
  photosOf,
  toGalleryItemExport,
  type GalleryItemExport,
  type PhotoRef
} from '@/core/backup/backupGallery'
import { getGalleryStoragePath } from '@/core/gallery/galleryPath'
import { readImageType } from '@/core/gallery/imageUpload'
import { galleryRepository, hallsRepository } from '@/repositories'
import type { ImportPayload } from '@/utils/backupPayload'

/** Photo files sent at the same time; each is a request of its own. */
const BATCH = 3

export interface PhotoRestoreReport {
  /** Avatar files stored. */
  avatars: number
  /** Gallery photos in place afterwards: file stored (or there already) and its row. */
  gallery: number
  /** Photos the data refers to that the archive does not hold, as `bucket/path`. */
  missing: string[]
  /** Photos that could not be restored, with the reason. */
  failed: { file: string; error: string }[]
}

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

/** True when the stored file has the size of `blob`: the same photo is there already. */
const isStored = (files: FileStore, ref: PhotoRef, blob: Blob) =>
  files.download(ref.bucket, ref.path).then(
    (there) => there?.size === blob.size,
    () => false
  )

/**
 * Stores one photo file. `false`: nothing was written because the same file is there
 * already (Supabase never replaces a gallery file). `known`: a row points at the file, so
 * it is looked for before it is sent.
 */
async function store(
  files: FileStore,
  ref: PhotoRef,
  blob: Blob,
  known = false
) {
  const type = await readImageType(blob)
  if (!type) throw new Error('Not a JPEG, PNG, GIF or WebP image')
  if (known && (await isStored(files, ref, blob))) return false
  try {
    await files.upload(ref.bucket, ref.path, blob, { contentType: type })
    return true
  } catch (error) {
    if (await isStored(files, ref, blob)) return false
    throw error
  }
}

/**
 * Restores the photos of a backup with photos, after its tree was restored: every avatar
 * file, then every gallery photo — its file, its row (unless a photo with that id is there
 * already) and its member tags. One file at a time per request, a few at once, so no
 * request carries more than one photo. Never rejects: a photo the archive lacks is listed
 * in `missing`, one that fails in `failed`, and the others still go through. A gallery row
 * is only written once its file is stored.
 */
export async function restorePhotos(
  connector: Pick<Connector, 'gateway' | 'files'>,
  archive: Pick<BackupArchive, 'photo'>,
  file: ImportPayload,
  options: {
    /** Who the restored gallery photos belong to (the signed-in admin). */
    createdBy?: string | null
    onProgress?: (done: number, total: number) => void
  } = {}
): Promise<PhotoRestoreReport> {
  const report: PhotoRestoreReport = {
    avatars: 0,
    gallery: 0,
    missing: [],
    failed: []
  }
  const gallery = galleryRepository(connector.gateway)
  const items = (file.gallery_items ?? []).flatMap((value) => {
    const item = toGalleryItemExport(value)
    return item ? [item] : []
  })
  const avatars = photosOf({ persons: file.persons })
  const total = avatars.length + items.length
  let done = 0
  const step = () => options.onProgress?.(++done, total)
  options.onProgress?.(0, total)

  /** The photo's content; `null` (and reported) when it is missing or unreadable. */
  const read = async (ref: PhotoRef) => {
    try {
      const blob = await archive.photo(ref)
      if (!blob) report.missing.push(photoName(ref))
      return blob
    } catch (error) {
      report.failed.push({ file: photoName(ref), error: messageOf(error) })
      return null
    }
  }

  const inBatches = async <T>(list: T[], run: (value: T) => Promise<void>) => {
    for (let i = 0; i < list.length; i += BATCH)
      await Promise.all(
        list.slice(i, i + BATCH).map((value) => run(value).finally(step))
      )
  }

  await inBatches(avatars, async (ref) => {
    const blob = await read(ref)
    if (!blob) return
    try {
      await store(connector.files, ref, blob)
      report.avatars++
    } catch (error) {
      report.failed.push({ file: photoName(ref), error: messageOf(error) })
    }
  })
  if (items.length === 0) return report

  // What is there already: photos keep their row, and a hall that is gone is not referred to.
  let existing: Set<string>
  try {
    existing = new Set((await gallery.listAll()).map((row) => row.id))
  } catch (error) {
    for (const item of items)
      report.failed.push({
        file: photoName({ bucket: 'gallery', path: item.image_url }),
        error: messageOf(error)
      })
    return report
  }
  const halls = new Set(
    await hallsRepository(connector.gateway)
      .list()
      .then(
        (rows) => rows.map((row) => row.id),
        () => []
      )
  )
  const members = new Set(file.persons.map((person) => person.id))
  const tags = new Map<string, Set<string>>()
  for (const tag of file.gallery_item_persons ?? []) {
    if (!members.has(tag.person_id)) continue
    const tagged = tags.get(tag.gallery_item_id) ?? new Set()
    tagged.add(tag.person_id)
    tags.set(tag.gallery_item_id, tagged)
  }

  await inBatches(items, async (item: GalleryItemExport) => {
    const ref: PhotoRef = { bucket: 'gallery', path: item.image_url }
    const blob = await read(ref)
    if (!blob) return
    let stored = false
    try {
      stored = await store(connector.files, ref, blob, existing.has(item.id))
      if (!existing.has(item.id)) {
        await gallery.create({
          id: item.id,
          title: item.title,
          description: item.description,
          image_url: item.image_url,
          event_date: item.event_date,
          hall_id:
            item.hall_id && halls.has(item.hall_id) ? item.hall_id : null,
          created_by: options.createdBy || null,
          ...(item.created_at ? { created_at: item.created_at } : {})
        })
      }
    } catch (error) {
      report.failed.push({ file: photoName(ref), error: messageOf(error) })
      // A file stored just now for a row that was not written would stay behind unused.
      if (stored && !existing.has(item.id))
        await connector.files
          .remove('gallery', [getGalleryStoragePath(item.image_url)])
          .catch(() => {})
      return
    }
    report.gallery++
    // A photo that was there kept its tags through the restore of the tree.
    const tagged = existing.has(item.id) ? undefined : tags.get(item.id)
    if (!tagged?.size) return
    try {
      await gallery.addTags(item.id, [...tagged])
    } catch (error) {
      report.failed.push({
        file: `${photoName(ref)} (tags)`,
        error: messageOf(error)
      })
    }
  })
  return report
}
