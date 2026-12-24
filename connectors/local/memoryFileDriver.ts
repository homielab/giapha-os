import type { FileDriver } from './files'

/** The file driver that keeps everything in memory: tests, and a preview without a disk. */
export function memoryFileDriver(): FileDriver & { files: Map<string, Blob> } {
  const files = new Map<string, Blob>()
  return {
    files,
    async write(path, data) {
      files.set(path, data)
    },
    async read(path) {
      return files.get(path) ?? null
    },
    async remove(path) {
      files.delete(path)
    },
    url: (path) =>
      `memory://files/${path.split('/').map(encodeURIComponent).join('/')}`
  }
}
