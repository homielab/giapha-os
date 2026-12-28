import { afterEach, describe, expect, spyOn, test } from 'bun:test'

import { createLocalFiles } from './local/files'
import { memoryFileDriver } from './local/memoryFileDriver'
import { withSamplePhotos } from './sampleFiles'

const SAMPLE = 'samples/dong-lua.webp'
const webp = { contentType: 'image/webp' }

const open = () => {
  const driver = memoryFileDriver()
  return { driver, files: withSamplePhotos(createLocalFiles(driver)) }
}

describe('sample photos', () => {
  const fetching = spyOn(globalThis, 'fetch')
  afterEach(() => {
    fetching.mockReset()
  })

  test('a sample has an address in the app, the others keep theirs', async () => {
    const { files } = open()
    const { urls } = await files.urls('gallery', [
      { path: SAMPLE },
      { path: '1700-abc.jpg' }
    ])
    expect(urls).toEqual({
      [SAMPLE]: `/${SAMPLE}`,
      '1700-abc.jpg': 'memory://files/gallery/1700-abc.jpg'
    })
  })

  test('samples alone need no storage', async () => {
    const { driver } = open()
    const files = withSamplePhotos({
      ...createLocalFiles(driver),
      urls: () => Promise.reject(new Error('no bucket'))
    })
    expect(await files.urls('gallery', [{ path: SAMPLE }])).toEqual({
      urls: { [SAMPLE]: `/${SAMPLE}` },
      expiresAt: Infinity
    })
  })

  test('storing or removing a sample leaves the storage alone', async () => {
    const { files, driver } = open()
    await files.upload('gallery', SAMPLE, new Blob(['x']), webp)
    expect(driver.files.size).toBe(0)
    await files.upload('gallery', 'a.webp', new Blob(['a']), webp)
    await files.remove('gallery', [SAMPLE, 'a.webp'])
    expect(driver.files.size).toBe(0)
  })

  test('a sample is read from the app; one that is not there is null', async () => {
    const { files } = open()
    fetching.mockResolvedValueOnce(new Response('photo'))
    expect(await (await files.download('gallery', SAMPLE))!.text()).toBe(
      'photo'
    )
    expect(fetching).toHaveBeenCalledWith(`/${SAMPLE}`)
    fetching.mockResolvedValueOnce(new Response('', { status: 404 }))
    expect(await files.download('gallery', SAMPLE)).toBeNull()
  })

  test('other buckets and odd paths go to the storage', async () => {
    const { files } = open()
    for (const [bucket, path] of [
      ['avatars', SAMPLE],
      ['gallery', 'samples/a/b.webp'],
      ['gallery', 'old/samples/a.webp']
    ]) {
      await files.upload(bucket, path, new Blob(['mine']), webp)
      expect(await (await files.download(bucket, path))!.text()).toBe('mine')
    }
    expect(fetching).not.toHaveBeenCalled()
  })
})
