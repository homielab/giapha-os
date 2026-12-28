import { describe, expect, test } from 'bun:test'

import {
  getAvatarStoragePath,
  NO_SIGNED_AVATAR_URLS,
  resolveAvatarUrl
} from './avatar'

const LEGACY_PUBLIC =
  'https://abc.supabase.co/storage/v1/object/public/avatars/p1_an.jpg'
const LEGACY_SIGNED =
  'https://abc.supabase.co/storage/v1/object/sign/avatars/p2_binh.png?token=x'

describe('getAvatarStoragePath', () => {
  test('reads paths from old URLs and new path-only values', () => {
    expect(getAvatarStoragePath(LEGACY_PUBLIC)).toBe('p1_an.jpg')
    expect(getAvatarStoragePath(LEGACY_SIGNED)).toBe('p2_binh.png')
    expect(getAvatarStoragePath('p3_chi.webp')).toBe('p3_chi.webp')
  })

  test('rejects external URLs, other buckets and path traversal', () => {
    expect(getAvatarStoragePath('https://evil.example/a.png')).toBeNull()
    expect(
      getAvatarStoragePath(
        'https://abc.supabase.co/storage/v1/object/public/gallery/a.png'
      )
    ).toBeNull()
    expect(getAvatarStoragePath('../secret')).toBeNull()
    expect(getAvatarStoragePath(null)).toBeNull()
  })
})

describe('resolveAvatarUrl', () => {
  const signed = {
    urls: { 'p1_an.jpg': 'https://abc.supabase.co/signed/p1' },
    expiresAt: 10 * 60 * 1000
  }

  test('uses the signed URL for old and new values while it is fresh', () => {
    expect(resolveAvatarUrl(LEGACY_PUBLIC, signed, 0)).toBe(
      'https://abc.supabase.co/signed/p1'
    )
    expect(resolveAvatarUrl('p1_an.jpg', signed, 0)).toBe(
      'https://abc.supabase.co/signed/p1'
    )
  })

  test('falls back to /api/avatar when unsigned or about to expire', () => {
    expect(resolveAvatarUrl('p9 new.png', signed, 0)).toBe(
      '/api/avatar?path=p9%20new.png'
    )
    expect(resolveAvatarUrl('p1_an.jpg', signed, 6 * 60 * 1000)).toBe(
      '/api/avatar?path=p1_an.jpg'
    )
    expect(resolveAvatarUrl('p1_an.jpg', NO_SIGNED_AVATAR_URLS)).toBe(
      '/api/avatar?path=p1_an.jpg'
    )
  })

  test('never names /api/avatar where no server answers it', () => {
    expect(resolveAvatarUrl('p9 new.png', signed, 0, false)).toBeNull()
    expect(
      resolveAvatarUrl('p1_an.jpg', NO_SIGNED_AVATAR_URLS, 0, false)
    ).toBeNull()
    // The data source's own address is kept, whatever its age.
    expect(resolveAvatarUrl('p1_an.jpg', signed, 6 * 60 * 1000, false)).toBe(
      'https://abc.supabase.co/signed/p1'
    )
  })

  test('returns null when there is no usable avatar', () => {
    expect(resolveAvatarUrl(null, signed)).toBeNull()
    expect(resolveAvatarUrl('https://evil.example/a.png', signed)).toBeNull()
  })
})
