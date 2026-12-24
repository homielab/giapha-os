import { ConnectorError } from '../errors'
import type { FileStore } from '../types'

/**
 * The few things the local file store needs from the device, so the same store keeps files
 * in a folder of the app and in memory in tests. `path` is `bucket/path`, already checked:
 * it never leaves the folder.
 */
export interface FileDriver {
  /** Stores the bytes, replacing a file already there; makes missing folders. */
  write(path: string, data: Blob): Promise<void>
  /** The bytes, or `null` when there is no such file. */
  read(path: string): Promise<Blob | null>
  /** Deletes the file; one that is not there is no error. */
  remove(path: string): Promise<void>
  /** An address the app's web view can load the file from. Never expires. */
  url(path: string): string
}

// The image types the buckets accept, by file extension: the folder keeps bytes only.
const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp'
}

const contentTypeOf = (path: string) =>
  CONTENT_TYPES[path.slice(path.lastIndexOf('.') + 1).toLowerCase()] ??
  'application/octet-stream'

/** `bucket/path`, refused when a part of it could point outside the files folder. */
function locate(bucket: string, path: string): string {
  const parts = [bucket, ...path.split('/')]
  if (
    parts.some(
      (part) => !part || part === '.' || part === '..' || /[\\\0]/.test(part)
    )
  ) {
    throw new ConnectorError(
      'invalid_query',
      `Not a file path: "${bucket}/${path}"`
    )
  }
  return parts.join('/')
}

const failed = (error: unknown) =>
  error instanceof ConnectorError
    ? error
    : new ConnectorError(
        'unknown',
        error instanceof Error ? error.message : String(error),
        { cause: error }
      )

/** Files in a folder on the device. One user, so every file may be read and replaced. */
export function createLocalFiles(driver: FileDriver): FileStore {
  return {
    async upload(bucket, path, file) {
      const target = locate(bucket, path)
      await driver.write(target, file).catch((err) => {
        throw failed(err)
      })
    },
    async remove(bucket, paths) {
      const targets = paths.map((path) => locate(bucket, path))
      try {
        await Promise.all(targets.map((target) => driver.remove(target)))
      } catch (err) {
        throw failed(err)
      }
    },
    async urls(bucket, files) {
      const urls: Record<string, string> = {}
      locate(bucket, 'x')
      for (const { path } of files) {
        // A stored value that is not a file of this folder has no address; the others do.
        try {
          urls[path] = driver.url(locate(bucket, path))
        } catch {
          continue
        }
      }
      return { urls, expiresAt: Infinity }
    },
    async download(bucket, path) {
      const target = locate(bucket, path)
      let data: Blob | null
      try {
        data = await driver.read(target)
      } catch (err) {
        throw failed(err)
      }
      return data && new Blob([data], { type: contentTypeOf(path) })
    }
  }
}
