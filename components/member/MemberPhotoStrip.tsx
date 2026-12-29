'use client'

import { Card } from '@homielab/vui-react/card'
import Link from 'next/link'

import GalleryImage from '@/components/gallery/GalleryImage'
import { galleryHref } from '@/core/gallery/galleryTags'
import type { GalleryItem } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

// Photos the member is tagged in. Each opens in the gallery lightbox, which
// is filtered to this member so Previous / Next stay within their photos.
export default function MemberPhotoStrip({
  personId,
  items,
  total
}: {
  personId: string
  items: GalleryItem[]
  total: number
}) {
  const { t } = useI18n()
  if (items.length === 0) return null

  return (
    <section
      aria-labelledby='member-photos-title'
      className='mt-6 print:hidden'>
      <Card role='none' className='*:block *:p-4 sm:*:p-6'>
        <div className='mb-4 flex items-center justify-between gap-3'>
          <h2
            id='member-photos-title'
            className='font-display text-xl font-semibold text-ink'>
            {t('memberPhotos')}
          </h2>
          <Link
            href={galleryHref({ member: personId })}
            className='text-sm font-medium text-primary underline-offset-2 hover:underline'>
            {t('memberPhotosSeeAll', { total })}
          </Link>
        </div>
        <ul className='flex gap-3 overflow-x-auto pb-2'>
          {items.map((item) => (
            <li key={item.id} className='shrink-0'>
              <Link
                href={galleryHref({ member: personId, photo: item.id })}
                title={t('memberPhotoOpen', { title: item.title })}
                className='block size-28 overflow-hidden rounded-lg bg-fill ring-focus transition hover:opacity-90 focus-visible:ring-2 sm:size-32'>
                <GalleryImage
                  item={item}
                  width={256}
                  height={256}
                  className='size-full object-cover'
                  loading='lazy'
                />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}
