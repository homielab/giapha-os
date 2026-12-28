'use client'

import { useEffect, useState, type ReactNode } from 'react'

import {
  AvatarUrlProvider,
  useInAvatarUrlProvider
} from '@/context/AvatarUrlContext'
import { NO_SIGNED_AVATAR_URLS } from '@/core/members/avatar'
import { useAvatarRoute } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { watchResign } from '@/lib/data/resign'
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
 * Never below an `AvatarUrlProvider`. Without `wholeList` only the app needs this: on the
 * web `/api/avatar` answers. `wholeList` asks on the web too, for a list of members where
 * one request beats one `/api/avatar` request per row; until the answer is there the
 * photos show the placeholder.
 */
export function MemberAvatarUrls({
  members,
  wholeList = false,
  children
}: {
  members: readonly AvatarRef[]
  wholeList?: boolean
  children: ReactNode
}) {
  const { files } = useConnector()
  const avatarRoute = useAvatarRoute()
  const inProvider = useInAvatarUrlProvider()
  const needed = !inProvider && (wholeList || !avatarRoute)
  const photos = needed ? photosKey(members) : ''
  // The app has no `/api/avatar` to fall back on when a signed address runs out, so a
  // list left open asks again before that (`lib/data/resign.ts`).
  const [round, setRound] = useState(0)
  const resigns = needed && !avatarRoute
  useEffect(() => {
    if (!resigns) return
    return watchResign(() => setRound((value) => value + 1))
  }, [resigns])
  // The addresses and the photos they were asked for.
  const [signed, setSigned] = useState({
    photos: '',
    urls: NO_SIGNED_AVATAR_URLS
  })

  useEffect(() => {
    if (!photos) return
    let current = true
    const refs = (JSON.parse(photos) as [string, string | null][]).map(
      ([avatar_url, updated_at]) => ({ avatar_url, updated_at })
    )
    void signAvatarUrlsWhereNeeded(files, refs, {
      avatarRoute,
      inProvider,
      wholeList
    }).then((urls) => current && setSigned({ photos, urls }))
    return () => {
      current = false
    }
  }, [photos, files, avatarRoute, inProvider, wholeList, round])

  if (!needed) return children
  return (
    <AvatarUrlProvider
      signedUrls={signed.urls}
      pending={signed.photos !== photos}>
      {children}
    </AvatarUrlProvider>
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
