'use client'

import { Alert } from '@homielab/vui-react/alert'
import { useSearchParams } from 'next/navigation'
import { useMemo } from 'react'

import GalleryClient from '@/components/gallery/GalleryClient'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { MemberAvatarUrls } from '@/components/member/MemberAvatarUrl'
import { GallerySigningError, parseGalleryPage } from '@/core/gallery/gallery'
import {
  parseGalleryMember,
  parseGalleryPhoto
} from '@/core/gallery/galleryTags'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { galleryPage, galleryPickers } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'

const MAIN = 'mx-auto flex w-full max-w-7xl flex-1 flex-col p-4 sm:p-8'

/**
 * The gallery, loaded in the browser: `?page=`, `?member=` (only the photos a member is
 * tagged in) and `?photo=` (the photo to open at first).
 */
export default function GalleryView() {
  const { t } = useI18n()
  const { session } = useAppConfig()
  const params = useSearchParams()
  const page = parseGalleryPage(params.get('page') ?? undefined)
  const memberId = parseGalleryMember(params.get('member') ?? undefined)
  const photoId = parseGalleryPhoto(params.get('photo') ?? undefined)

  const resource = useMemo(() => galleryPage(page, memberId), [page, memberId])
  const gallery = useData(resource)
  const pickers = useData(galleryPickers)

  // No address could be made for any photo: say what to check, the rest of the app works.
  if (!gallery.data && gallery.error instanceof GallerySigningError)
    return (
      <main className={MAIN}>
        <Alert tone='danger' live>
          <h1 className='pt-0.5 text-sm leading-tight font-semibold'>
            {t('galleryLoadErrorTitle')}
          </h1>
          <p className='mt-1'>{t('galleryLoadErrorDescription')}</p>
        </Alert>
      </main>
    )
  if (!gallery.data || !pickers.data) {
    // The route's error screen; its "try again" starts a fresh load.
    const error = gallery.data ? pickers.error : gallery.error
    if (error !== undefined) throw error
    return <LoadingComponent />
  }

  return (
    <main className={MAIN}>
      {/* One request for the photos of every member the filter and the tags offer */}
      <MemberAvatarUrls members={pickers.data.persons} wholeList>
        <GalleryClient
          items={gallery.data.items}
          page={gallery.data.page}
          pageCount={gallery.data.pageCount}
          total={gallery.data.total}
          isAdmin={session.isAdmin}
          persons={pickers.data.persons}
          halls={pickers.data.halls}
          memberId={memberId}
          photoId={photoId}
        />
      </MemberAvatarUrls>
    </main>
  )
}
