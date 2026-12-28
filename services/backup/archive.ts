import type { FileStore } from '@/connectors'
import { BACKUP_JSON } from '@/core/backup/backupArchive'
import { photoName, photosOf } from '@/core/backup/backupGallery'
import { ZipWriter } from '@/core/backup/zipArchive'
import type { BackupPayload } from '@/utils/backupPayload'

/** Photo files asked for at the same time. */
const BATCH = 4

export interface BuiltArchive {
  /** The .zip: `backup.json` and the photo files beside it. */
  archive: Blob
  /** Photo files in the archive. */
  photos: number
  /** Photos the data refers to that could not be read, as `bucket/path`. */
  missing: string[]
}

/**
 * The backup with photos of an exported payload: the JSON plus the avatar of every member
 * in it and every gallery photo. A photo that cannot be read is left out and listed; it
 * never fails the backup.
 */
export async function buildBackupArchive(
  files: Pick<FileStore, 'download'>,
  payload: BackupPayload,
  onProgress?: (done: number, total: number) => void
): Promise<BuiltArchive> {
  const writer = new ZipWriter()
  await writer.add(
    BACKUP_JSON,
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  )

  const refs = photosOf(payload)
  const missing: string[] = []
  let photos = 0
  onProgress?.(0, refs.length)
  for (let i = 0; i < refs.length; i += BATCH) {
    const batch = refs.slice(i, i + BATCH)
    const blobs = await Promise.all(
      batch.map((ref) =>
        files.download(ref.bucket, ref.path).catch((error) => {
          console.error('Photo not read for the backup:', photoName(ref), error)
          return null
        })
      )
    )
    for (const [index, blob] of blobs.entries()) {
      if (blob) {
        await writer.add(photoName(batch[index]), blob)
        photos++
      } else missing.push(photoName(batch[index]))
    }
    onProgress?.(Math.min(i + BATCH, refs.length), refs.length)
  }
  return { archive: writer.finish(), photos, missing }
}
