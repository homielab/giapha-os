import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import { AvatarUrlProvider, useAvatarUrl } from '@/context/AvatarUrlContext'
import type { SignedAvatarUrls } from '@/core/members/avatar'

const SIGNED = 'https://files.example/p1_an.jpg?token=1'

function Shown({ avatar }: { avatar: string }) {
  return <>{useAvatarUrl()(avatar) ?? 'placeholder'}</>
}

const shown = (signed: Record<string, string>, pending: boolean) => {
  const signedUrls: SignedAvatarUrls = {
    urls: signed,
    expiresAt: Date.now() + 60 * 60 * 1000
  }
  // No AppConfigProvider above: `/api/avatar` exists, as on the web.
  return renderToStaticMarkup(
    <AvatarUrlProvider signedUrls={signedUrls} pending={pending}>
      <Shown avatar='p1_an.jpg' />
    </AvatarUrlProvider>
  ).replaceAll('&amp;', '&')
}

describe('a list whose addresses are on their way', () => {
  test('a photo waits as the placeholder instead of asking /api/avatar', () => {
    expect(shown({}, true)).toBe('placeholder')
  })

  test('a photo that already has its address keeps it', () => {
    expect(shown({ 'p1_an.jpg': SIGNED }, true)).toBe(SIGNED)
  })

  test('once they are there, a photo left without one asks /api/avatar', () => {
    expect(shown({ 'p1_an.jpg': SIGNED }, false)).toBe(SIGNED)
    expect(shown({}, false)).toStartWith('/api/avatar?')
  })
})
