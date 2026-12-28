'use client'

import { createContext, useCallback, useContext, useMemo } from 'react'

import {
  NO_SIGNED_AVATAR_URLS,
  resolveAvatarUrl,
  type SignedAvatarUrls
} from '@/core/members/avatar'
import { useAvatarRoute } from '@/lib/data/AppConfigProvider'

// null = no provider above: avatars load through `/api/avatar` (on the web).
const AvatarUrlContext = createContext<{
  signedUrls: SignedAvatarUrls
  pending: boolean
} | null>(null)

// Hands the avatar URLs a screen signed in one request to every avatar below it. Outside
// a provider avatars load through `/api/avatar`. `pending`: the addresses are on their
// way, so a photo without one waits as the placeholder instead of asking `/api/avatar`.
export function AvatarUrlProvider({
  signedUrls,
  pending = false,
  children
}: {
  signedUrls: SignedAvatarUrls
  pending?: boolean
  children: React.ReactNode
}) {
  const value = useMemo(() => ({ signedUrls, pending }), [signedUrls, pending])
  return (
    <AvatarUrlContext.Provider value={value}>
      {children}
    </AvatarUrlContext.Provider>
  )
}

/** Returns a function mapping a stored `avatar_url` to a displayable URL. */
export function useAvatarUrl() {
  const context = useContext(AvatarUrlContext)
  const signedUrls = context?.signedUrls ?? NO_SIGNED_AVATAR_URLS
  // The app has no `/api/avatar`: a photo without an address shows the placeholder.
  const route = useAvatarRoute() && !context?.pending
  return useCallback(
    (value: string | null | undefined) =>
      resolveAvatarUrl(value, signedUrls, Date.now(), route),
    [signedUrls, route]
  )
}

/** True below an `AvatarUrlProvider`, so a component need not sign again. */
export function useInAvatarUrlProvider() {
  return useContext(AvatarUrlContext) !== null
}
