import path from 'node:path'

import { Glob } from 'bun'
import { describe, expect, test } from 'bun:test'

// A file named `x.cloud.tsx` is built for the web only, `x.app.tsx` for the app only, a
// plain `x.tsx` for both (`pageExtensions` in next.config.ts). A plain file beside one of
// its variants would give one build two files for the same route.

const root = path.join(import.meta.dir, '..')
const VARIANT = /\.(cloud|app)(?=\.tsx?$)/

describe('the files of the two builds', () => {
  test('no route file is both shared and specific to a build', () => {
    const files = [...new Glob('app/**/*.{ts,tsx}').scanSync(root)]
    const plain = new Set(files.filter((file) => !VARIANT.test(file)))
    const clashes = files.filter(
      (file) => VARIANT.test(file) && plain.has(file.replace(VARIANT, ''))
    )
    expect(clashes).toEqual([])
  })

  test('the request proxy is built for the web only', async () => {
    expect(await Bun.file(path.join(root, 'proxy.cloud.ts')).exists()).toBe(
      true
    )
    expect(await Bun.file(path.join(root, 'proxy.ts')).exists()).toBe(false)
  })
})
