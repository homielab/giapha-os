import type { FileDriver } from './files'
import { memoryFileDriver } from './memoryFileDriver'

/**
 * Files kept in the browser's memory, with addresses an `<img>` can load (`blob:`): the
 * preview of the app in a browser. An address lives as long as its file.
 */
export function objectUrlFileDriver(): FileDriver {
  const memory = memoryFileDriver()
  const urls = new Map<string, string>()
  const forget = (path: string) => {
    const url = urls.get(path)
    if (url) URL.revokeObjectURL(url)
    urls.delete(path)
  }
  return {
    read: memory.read,
    async write(path, data) {
      forget(path)
      await memory.write(path, data)
    },
    async remove(path) {
      forget(path)
      await memory.remove(path)
    },
    url(path) {
      const file = memory.files.get(path)
      if (!file) return memory.url(path)
      let url = urls.get(path)
      if (!url) {
        url = URL.createObjectURL(file)
        urls.set(path, url)
      }
      return url
    }
  }
}
