'use client'

import { useEffect, useState, type ReactNode } from 'react'

import {
  AvatarUrlProvider,
  useInAvatarUrlProvider
} from '@/context/AvatarUrlContext'
import { NO_SIGNED_AVATAR_URLS } from '@/core/members/avatar'
import { useAvatarRoute } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { signAvatarUrlsWhereNeeded, type AvatarRef } from '@/services/members'

/** The photos to ask for, as text: the same photos give the same text on every render. */
const photosKey = (members: readonly AvatarRef[]) =>
  JSON.stringify(
    members
      .filter((member) => member.avatar_url)
      .map((member) => [member.avatar_url, member.updated_at ?? null])
  )

/**
 * Gives the photos below it their addresses where no screen loader asked for them: a person
 * picker's list. They are asked for in one request, and again only when the photos change.
 * Only the app needs this, and only outside an `AvatarUrlProvider`: on the web `/api/avatar`
 * answers.
 */
export function MemberAvatarUrls({
  members,
  children
}: {
  members: readonly AvatarRef[]
  children: ReactNode
}) {
  const { files } = useConnector()
  const avatarRoute = useAvatarRoute()
  const inProvider = useInAvatarUrlProvider()
  const needed = !avatarRoute && !inProvider
  const photos = needed ? photosKey(members) : ''
  const [signedUrls, setSignedUrls] = useState(NO_SIGNED_AVATAR_URLS)

  useEffect(() => {
    if (!photos) return
    let current = true
    const refs = (JSON.parse(photos) as [string, string | null][]).map(
      ([avatar_url, updated_at]) => ({ avatar_url, updated_at })
    )
    void signAvatarUrlsWhereNeeded(files, refs, {
      avatarRoute,
      inProvider
    }).then((signed) => current && setSignedUrls(signed))
    return () => {
      current = false
    }
  }, [photos, files, avatarRoute, inProvider])

  if (!needed) return children
  return (
    <AvatarUrlProvider signedUrls={signedUrls}>{children}</AvatarUrlProvider>
  )
}

/** The same for one photo: a member's own page and edit form. */
export default function MemberAvatarUrl({
  avatar,
  children
}: {
  /** The stored `avatar_url`. */
  avatar: string | null | undefined
  children: ReactNode
}) {
  return (
    <MemberAvatarUrls members={[{ avatar_url: avatar }]}>
      {children}
    </MemberAvatarUrls>
  )
}
