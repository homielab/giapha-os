import GalleryClient from '@/components/GalleryClient'
import { getServerTranslations } from '@/lib/i18n/server'
import { attachGalleryTags, loadGalleryPage } from '@/services/gallery'
import { loadHalls } from '@/services/hall'
import type { Person } from '@/types'
import { GallerySigningError, parseGalleryPage } from '@/utils/gallery'
import { parseGalleryMember, parseGalleryPhoto } from '@/utils/galleryTags'
import { PERSON_PICKER_COLUMNS } from '@/utils/personColumns'
import { fetchAllRowsOrThrow } from '@/utils/supabase/fetchAll'
import { getConnector } from '@/utils/supabase/gateway'
import { getIsAdmin, getSupabase } from '@/utils/supabase/queries'

export async function generateMetadata() {
  const { t } = await getServerTranslations()
  return {
    title: t('galleryTitle'),
    description: t('galleryDescription')
  }
}

export default async function GalleryPage({
  searchParams
}: {
  searchParams: Promise<{
    page?: string | string[]
    member?: string | string[]
    photo?: string | string[]
  }>
}) {
  const [supabase, connector, isAdmin, params] = await Promise.all([
    getSupabase(),
    getConnector(),
    getIsAdmin(),
    searchParams
  ])

  const { gateway } = connector

  const memberId = parseGalleryMember(params.member)
  const photoId = parseGalleryPhoto(params.photo)

  let gallery
  try {
    gallery = await loadGalleryPage(
      connector,
      parseGalleryPage(params.page),
      memberId
    )
  } catch (error) {
    if (!(error instanceof GallerySigningError)) throw error
    const { t } = await getServerTranslations()
    return (
      <main className='mx-auto flex w-full max-w-7xl flex-1 flex-col p-4 sm:p-8'>
        <div role='alert' className='vui-alert' data-tone='danger'>
          <h1 className='vui-alert-title'>{t('galleryLoadErrorTitle')}</h1>
          <p className='vui-alert-text'>{t('galleryLoadErrorDescription')}</p>
        </div>
      </main>
    )
  }
  const { page, pageCount, total } = gallery
  const [items, { data: persons }, { halls }] = await Promise.all([
    attachGalleryTags(gateway, gallery.items),
    // Names for the member filter, the tags and the tag picker.
    fetchAllRowsOrThrow<Person>(
      (from, to) =>
        supabase
          .from('persons')
          .select(PERSON_PICKER_COLUMNS)
          .order('full_name')
          .order('id')
          .range(from, to) as unknown as PromiseLike<{
          data: Person[] | null
          error: { message: string } | null
        }>
    ),
    loadHalls(gateway)
  ])

  return (
    <main className='mx-auto flex w-full max-w-7xl flex-1 flex-col p-4 sm:p-8'>
      <GalleryClient
        items={items}
        page={page}
        pageCount={pageCount}
        total={total}
        isAdmin={isAdmin}
        persons={persons}
        hallId={halls[0]?.id ?? null}
        memberId={memberId}
        photoId={photoId}
      />
    </main>
  )
}
