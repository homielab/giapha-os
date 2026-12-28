'use client'

import GalleryImage from '@/components/gallery/GalleryImage'
import type { GalleryItem } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

/** Gallery photos marked as the hall's; each opens full size in a new tab. */
export default function HallPhotos({ items }: { items: GalleryItem[] }) {
  const { t } = useI18n()
  if (items.length === 0)
    return <p className='text-sm text-ink-muted'>{t('hallPhotosEmpty')}</p>

  return (
    <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={item.image_url}
            target='_blank'
            rel='noreferrer'
            title={t('hallPhotoOpen', { title: item.title })}
            className='block aspect-4/3 overflow-hidden rounded-lg bg-fill ring-focus transition hover:opacity-90 focus-visible:ring-2'>
            <GalleryImage
              item={item}
              width={480}
              height={360}
              className='size-full object-cover'
              loading='lazy'
            />
          </a>
          <p className='mt-1.5 text-sm text-ink'>{item.title}</p>
        </li>
      ))}
    </ul>
  )
}
