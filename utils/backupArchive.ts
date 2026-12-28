import { MAX_IMAGE_BYTES } from '@/core/gallery/imageUpload'
import { photoName, photosOf, type PhotoRef } from '@/utils/backupGallery'
import { readZip, ZipFormatError, type ZipEntry } from '@/utils/zipArchive'

// The backup with photos: a ZIP holding `backup.json` (the JSON backup) and the photo files
// under `avatars/` and `gallery/`.

export const BACKUP_JSON = 'backup.json'

/** Largest `backup.json` read into memory. */
const MAX_BACKUP_JSON_BYTES = 100 * 1024 * 1024

/** A backup with photos that was opened: its data, and its photo files read on demand. */
export interface BackupArchive {
  /** The parsed `backup.json`; not validated yet. */
  payload: unknown
  /** How many of the photos the data refers to are in the archive. */
  photoCount: number
  /**
   * One photo file; `null` when the archive does not have it. Rejects with a
   * `ZipFormatError` when the file is damaged or larger than a photo can be.
   */
  photo(ref: PhotoRef): Promise<Blob | null>
}

/**
 * Opens a backup with photos. `null`: the ZIP holds no `backup.json` (a CSV export).
 * Rejects with a `ZipFormatError` when the file is not a readable ZIP or its `backup.json`
 * is not JSON.
 */
export async function openBackupArchive(
  file: Blob
): Promise<BackupArchive | null> {
  const entries = await readZip(file)

  // A backup that was unpacked and packed again often sits in one folder.
  let prefix = ''
  if (!entries.has(BACKUP_JSON)) {
    const nested = [...entries.keys()].filter(
      (name) =>
        name.endsWith(`/${BACKUP_JSON}`) && !name.startsWith('__MACOSX/')
    )
    if (nested.length !== 1) return null
    prefix = nested[0].slice(0, -BACKUP_JSON.length)
  }

  const json = entries.get(prefix + BACKUP_JSON) as ZipEntry
  if (json.size > MAX_BACKUP_JSON_BYTES)
    throw new ZipFormatError(`${BACKUP_JSON} is too large`)
  let payload: unknown
  try {
    payload = JSON.parse(await (await json.read()).text())
  } catch (error) {
    if (error instanceof ZipFormatError) throw error
    throw new ZipFormatError(`${BACKUP_JSON} is not valid JSON`)
  }

  const entryOf = (ref: PhotoRef) => entries.get(prefix + photoName(ref))
  const refs =
    payload && typeof payload === 'object'
      ? photosOf(payload as Parameters<typeof photosOf>[0])
      : []
  return {
    payload,
    photoCount: refs.filter(entryOf).length,
    async photo(ref) {
      const entry = entryOf(ref)
      if (!entry) return null
      if (entry.size > MAX_IMAGE_BYTES)
        throw new ZipFormatError(`Too large for a photo: ${entry.name}`)
      return entry.read()
    }
  }
}
