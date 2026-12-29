'use client'

import { useSearchParams } from 'next/navigation'
import { useMemo } from 'react'

import LoadingComponent from '@/components/layout/LoadingComponent'
import MembersViews from '@/components/member/MembersViews'
import ViewToggle from '@/components/member/ViewToggle'
import LazyMemberDetailModal from '@/components/modal/LazyMemberDetailModal'
import { AvatarUrlProvider } from '@/context/AvatarUrlContext'
import { MemberListProvider } from '@/context/MemberListContext'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { familyTree } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'
import { pickDefaultRootId } from '@/utils/treeRoot'
import { parseViewMode } from '@/utils/viewMode'

/**
 * The family as a tree, a mind map, bubbles or a list, loaded in the browser. One request
 * signs every avatar of the page instead of one `/api/avatar` round trip per member.
 */
export default function MembersView() {
  const { session } = useAppConfig()
  const { t } = useI18n()
  const searchParams = useSearchParams()
  const { data, error } = useData(familyTree)

  const view = searchParams.get('view')
  const rootId = searchParams.get('rootId')
  // Without a root in the address, or with one that is gone, open on the earliest ancestor.
  const initialRootId = useMemo(() => {
    if (!data) return null
    return rootId && data.persons.some((person) => person.id === rootId)
      ? rootId
      : pickDefaultRootId(data.persons, data.relationships)
  }, [data, rootId])

  if (!data) {
    // The route's error screen; its "try again" starts a fresh load.
    if (error !== undefined) throw error
    return <LoadingComponent />
  }

  return (
    <AvatarUrlProvider signedUrls={data.signedAvatarUrls}>
      <MemberListProvider
        initialView={view === null ? undefined : parseViewMode(view)}
        initialRootId={initialRootId}
        initialShowAvatar={searchParams.get('avatar') !== 'hide'}>
        {/* The page shows no title of its own: the views are the page. */}
        <h1 className='sr-only'>{t('familyTree')}</h1>
        <ViewToggle />
        <MembersViews
          persons={data.persons}
          relationships={data.relationships}
          canEdit={session.isEditor}
        />

        <LazyMemberDetailModal />
      </MemberListProvider>
    </AvatarUrlProvider>
  )
}
