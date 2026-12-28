import type { FileStore } from './types'

// The photos of the sample family (docs/seed.sql) ship with the app in `public/samples/`,
// so they show on any installation without a file in its storage, and nobody can delete
// them. A gallery row points at one with the path `samples/<name>.webp`; uploads never get
// such a name (`uploadGalleryImage`).
const SAMPLE_PHOTO = /^samples\/[a-z0-9-]+\.webp$/

const isSample = (bucket: string, path: string) =>
  bucket === 'gallery' && SAMPLE_PHOTO.test(path)

const addressOf = (path: string) => `/${path}`

/**
 * The file store, with the sample photos read from the app itself. Storing or removing one
 * does nothing: it is always there.
 */
export function withSamplePhotos(files: FileStore): FileStore {
  return {
    async upload(bucket, path, file, options) {
      if (!isSample(bucket, path))
        await files.upload(bucket, path, file, options)
    },
    async remove(bucket, paths) {
      const stored = paths.filter((path) => !isSample(bucket, path))
      if (stored.length > 0 || paths.length === 0)
        await files.remove(bucket, stored)
    },
    async urls(bucket, refs) {
      const samples = refs.filter(({ path }) => isSample(bucket, path))
      if (samples.length === 0) return files.urls(bucket, refs)
      const addresses = Object.fromEntries(
        samples.map(({ path }) => [path, addressOf(path)])
      )
      const stored = refs.filter(({ path }) => !isSample(bucket, path))
      if (stored.length === 0) return { urls: addresses, expiresAt: Infinity }
      const { urls, expiresAt } = await files.urls(bucket, stored)
      return { urls: { ...urls, ...addresses }, expiresAt }
    },
    async download(bucket, path) {
      if (!isSample(bucket, path)) return files.download(bucket, path)
      const response = await fetch(addressOf(path)).catch(() => null)
      return response?.ok ? response.blob() : null
    }
  }
}
