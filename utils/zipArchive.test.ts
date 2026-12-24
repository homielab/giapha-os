import { describe, expect, test } from 'bun:test'
import JSZip from 'jszip'

import {
  crc32,
  isSafeZipName,
  readZip,
  ZipFormatError,
  ZipWriter
} from './zipArchive'

const bytes = (...values: number[]) => new Blob([new Uint8Array(values)])
const text = async (blob: Blob) => new TextDecoder().decode(await blob.bytes())

async function sample(zip64 = false) {
  const writer = new ZipWriter({ zip64 })
  await writer.add('backup.json', new Blob(['{"tên":"Nguyễn"}']))
  await writer.add('gallery/ảnh 1.jpg', bytes(0xff, 0xd8, 0xff, 0, 1, 2))
  await writer.add('avatars/empty.png', new Blob([]))
  return writer.finish()
}

describe('zip archive', () => {
  test('crc32 of a known value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })

  test.each([false, true])(
    'what is written is read back, zip64 %p',
    async (zip64) => {
      const entries = await readZip(await sample(zip64))
      expect([...entries.keys()]).toEqual([
        'backup.json',
        'gallery/ảnh 1.jpg',
        'avatars/empty.png'
      ])
      expect(await text(await entries.get('backup.json')!.read())).toBe(
        '{"tên":"Nguyễn"}'
      )
      const photo = entries.get('gallery/ảnh 1.jpg')!
      expect(photo.size).toBe(6)
      expect([...(await (await photo.read()).bytes())]).toEqual([
        0xff, 0xd8, 0xff, 0, 1, 2
      ])
      expect((await entries.get('avatars/empty.png')!.read()).size).toBe(0)
    }
  )

  test.each([false, true])(
    'another ZIP program reads the archive, zip64 %p',
    async (zip64) => {
      const zip = await JSZip.loadAsync(await (await sample(zip64)).bytes(), {
        checkCRC32: true
      })
      expect(Object.keys(zip.files).sort()).toEqual([
        'avatars/empty.png',
        'backup.json',
        'gallery/ảnh 1.jpg'
      ])
      expect(await zip.file('backup.json')!.async('string')).toBe(
        '{"tên":"Nguyễn"}'
      )
      expect([
        ...(await zip.file('gallery/ảnh 1.jpg')!.async('uint8array'))
      ]).toEqual([0xff, 0xd8, 0xff, 0, 1, 2])
    }
  )

  test.each(['STORE', 'DEFLATE'] as const)(
    'reads an archive packed again by another program, %s',
    async (compression) => {
      const zip = new JSZip()
      zip.file('backup.json', 'x'.repeat(5000))
      zip.file('gallery/a.jpg', new Uint8Array([1, 2, 3]))
      zip.folder('empty')
      const packed = await zip.generateAsync({ type: 'blob', compression })
      const entries = await readZip(packed)
      expect([...entries.keys()].sort()).toEqual([
        'backup.json',
        'gallery/a.jpg'
      ])
      expect(await text(await entries.get('backup.json')!.read())).toBe(
        'x'.repeat(5000)
      )
    }
  )

  test('a damaged file is refused when it is read, the others still open', async () => {
    const data = await (await sample()).bytes()
    // The first byte of the photo's content.
    const at = data.indexOf(0xd8) - 1
    data[at] ^= 0xff
    const entries = await readZip(new Blob([data]))
    expect(entries.get('gallery/ảnh 1.jpg')!.read()).rejects.toBeInstanceOf(
      ZipFormatError
    )
    expect((await entries.get('backup.json')!.read()).size).toBeGreaterThan(0)
  })

  test('what is not a ZIP, or a cut one, is refused', async () => {
    expect(readZip(new Blob(['not a zip at all']))).rejects.toBeInstanceOf(
      ZipFormatError
    )
    expect(readZip(new Blob([]))).rejects.toBeInstanceOf(ZipFormatError)
    const whole = await sample()
    expect(readZip(whole.slice(0, whole.size - 10))).rejects.toBeInstanceOf(
      ZipFormatError
    )
  })

  test('names that could leave the folder or repeat are refused', async () => {
    expect(isSafeZipName('gallery/a.jpg')).toBe(true)
    for (const name of ['', '/a', 'a//b', '../a', 'a/..', 'a\\b', 'a/./b'])
      expect(isSafeZipName(name)).toBe(false)
    const writer = new ZipWriter()
    await writer.add('a', new Blob(['1']))
    expect(writer.add('a', new Blob(['2']))).rejects.toThrow()
    expect(writer.add('../b', new Blob(['2']))).rejects.toThrow()
  })
})
