import { describe, expect, test } from 'bun:test'

import { ConnectorError } from '../errors'
import { createLocalFiles } from './files'
import { memoryFileDriver } from './memoryFileDriver'

const open = () => {
  const driver = memoryFileDriver()
  return { driver, files: createLocalFiles(driver) }
}
const jpeg = { contentType: 'image/jpeg' }

describe('local files', () => {
  test('a stored file is read back with the type of its extension', async () => {
    const { files } = open()
    await files.upload('avatars', 'p1_an.JPG', new Blob(['abc']), jpeg)
    const blob = await files.download('avatars', 'p1_an.JPG')
    expect(await blob!.text()).toBe('abc')
    expect(blob!.type).toBe('image/jpeg')
  })

  test('uploading again replaces the file', async () => {
    const { files, driver } = open()
    await files.upload('gallery', 'a.png', new Blob(['old']), jpeg)
    await files.upload('gallery', 'a.png', new Blob(['new']), jpeg)
    expect(await (await files.download('gallery', 'a.png'))!.text()).toBe('new')
    expect(driver.files.size).toBe(1)
  })

  test('buckets are apart; a missing file is null', async () => {
    const { files } = open()
    await files.upload('avatars', 'a.png', new Blob(['a']), jpeg)
    expect(await files.download('gallery', 'a.png')).toBeNull()
  })

  test('remove deletes the files given; one that is not there is no error', async () => {
    const { files, driver } = open()
    await files.upload('gallery', 'a_1.png', new Blob(['a']), jpeg)
    await files.upload('gallery', 'ab1.png', new Blob(['b']), jpeg)
    await files.remove('gallery', ['a_1.png', 'gone.png'])
    expect([...driver.files.keys()]).toEqual(['gallery/ab1.png'])
  })

  test('addresses come from the driver and never expire', async () => {
    const { files } = open()
    const result = await files.urls('gallery', [
      { path: 'trip/a b.png' },
      { path: '' }
    ])
    expect(result).toEqual({
      urls: { 'trip/a b.png': 'memory://files/gallery/trip/a%20b.png' },
      expiresAt: Infinity
    })
  })

  test('a stored value that is not a file is left out, the others keep their address', async () => {
    const { files } = open()
    const result = await files.urls('gallery', [
      { path: 'a//b.png' },
      { path: '../a.png' },
      { path: 'ok.png' }
    ])
    expect(Object.keys(result.urls)).toEqual(['ok.png'])
  })

  test('a path that could leave the folder is refused', async () => {
    const { files, driver } = open()
    const blob = new Blob(['x'])
    for (const path of [
      '../a.png',
      'a/../../b.png',
      '/etc/passwd',
      'a\\b',
      ''
    ]) {
      for (const run of [
        () => files.upload('gallery', path, blob, jpeg),
        () => files.download('gallery', path),
        () => files.remove('gallery', [path])
      ]) {
        const error = await run().catch((err: unknown) => err)
        expect(error).toBeInstanceOf(ConnectorError)
        expect((error as ConnectorError).code).toBe('invalid_query')
      }
    }
    await expect(files.urls('..', [{ path: 'a.png' }])).rejects.toBeInstanceOf(
      ConnectorError
    )
    expect(driver.files.size).toBe(0)
  })

  test('a driver failure is a ConnectorError', async () => {
    const { driver } = open()
    driver.write = async () => {
      throw new Error('disk full')
    }
    const error = await createLocalFiles(driver)
      .upload('gallery', 'a.png', new Blob(['x']), jpeg)
      .catch((err: unknown) => err)
    expect(error).toBeInstanceOf(ConnectorError)
    expect((error as Error).message).toBe('disk full')
  })
})
