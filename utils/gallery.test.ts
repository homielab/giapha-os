import { describe, expect, test } from 'bun:test'

import {
  GALLERY_PAGE_SIZE,
  getGalleryPageCount,
  parseGalleryPage,
  shouldResignGallery
} from './gallery'

describe('parseGalleryPage', () => {
  test('reads positive integers and defaults to page 1', () => {
    expect(parseGalleryPage('3')).toBe(3)
    expect(parseGalleryPage(['2', '5'])).toBe(2)
    expect(parseGalleryPage(undefined)).toBe(1)
    expect(parseGalleryPage('0')).toBe(1)
    expect(parseGalleryPage('-2')).toBe(1)
    expect(parseGalleryPage('abc')).toBe(1)
    expect(parseGalleryPage('1.5')).toBe(1)
  })

  test('page count is at least 1', () => {
    expect(getGalleryPageCount(0)).toBe(1)
    expect(getGalleryPageCount(GALLERY_PAGE_SIZE)).toBe(1)
    expect(getGalleryPageCount(GALLERY_PAGE_SIZE + 1)).toBe(2)
  })
})

describe('shouldResignGallery', () => {
  const signedAt = 1_000_000
  const minutes = (n: number) => signedAt + n * 60 * 1000

  test('re-signs once the URLs are 55 minutes old', () => {
    expect(
      shouldResignGallery({
        signedAt,
        now: minutes(54),
        alreadyResigned: false
      })
    ).toBe(false)
    expect(
      shouldResignGallery({
        signedAt,
        now: minutes(55),
        alreadyResigned: false
      })
    ).toBe(true)
  })

  test('re-signs when an image fails after its URL could have expired', () => {
    expect(
      shouldResignGallery({
        signedAt,
        now: minutes(2),
        alreadyResigned: false,
        imageFailed: true
      })
    ).toBe(true)
  })

  test('ignores a fresh URL that fails, so a broken image does not loop', () => {
    expect(
      shouldResignGallery({
        signedAt,
        now: signedAt + 5000,
        alreadyResigned: false,
        imageFailed: true
      })
    ).toBe(false)
  })

  test('never re-signs twice for the same signing', () => {
    expect(
      shouldResignGallery({
        signedAt,
        now: minutes(90),
        alreadyResigned: true,
        imageFailed: true
      })
    ).toBe(false)
  })
})
