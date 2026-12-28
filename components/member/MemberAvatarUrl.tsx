'use client'

import { useEffect, useState, type ReactNode } from 'react'

import {
  AvatarUrlProvider,
  useInAvatarUrlProvider
} from '@/context/AvatarUrlContext'
import { NO_SIGNED_AVATAR_URLS } from '@/core/members/avatar'
import { useAvatarRoute } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { signAvatarUrls } from '@/services/members'

/**
 * Gives the photo below it its address on a member's own page and edit form, where no list
 * asked for it. Only the app needs this: on the web `/api/avatar` answers.
 */
export default function MemberAvatarUrl({
  avatar,
  children
}: {
  /** The stored `avatar_url`. */
  avatar: string | null | undefined
  children: ReactNode
}) {
  const { files } = useConnector()
  const inProvider = useInAvatarUrlProvider()
  const needed = !useAvatarRoute() && !inProvider
  const [signedUrls, setSignedUrls] = useState(NO_SIGNED_AVATAR_URLS)

  useEffect(() => {
    if (!needed || !avatar) return
    let current = true
    void signAvatarUrls(files, [{ avatar_url: avatar }]).then(
      (signed) => current && setSignedUrls(signed)
    )
    return () => {
      current = false
    }
  }, [avatar, files, needed])

  if (!needed) return children
  return (
    <AvatarUrlProvider signedUrls={signedUrls}>{children}</AvatarUrlProvider>
  )
}
