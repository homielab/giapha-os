'use client'

import dayjs from 'dayjs'
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'

import GalleryImage from '@/components/GalleryImage'
import { useModalA11y } from '@/hooks/useModalA11y'
import { useI18n } from '@/lib/i18n/useI18n'
import { GalleryItem } from '@/types'

interface GalleryLightboxProps {
  item: GalleryItem
  isAdmin?: boolean
  isDeleting: boolean
  /** Members tagged in the photo, shown as links to their pages. */
  people?: { id: string; name: string }[]
  onClose: () => void
  onEdit?: (item: GalleryItem) => void
  onDelete: (item: GalleryItem) => void
  /** 1-based position of `item` among `total` browsable items. */
  position?: number
  total?: number
  onPrev?: () => void
  onNext?: () => void
}

export default function GalleryLightbox({
  item,
  isAdmin,
  isDeleting,
  people = [],
  onClose,
  onEdit,
  onDelete,
  position = 1,
  total = 1,
  onPrev,
  onNext
}: GalleryLightboxProps) {
  const { t } = useI18n()
  const titleId = useId()
  const dialogRef = useModalA11y(onClose)
  const hasPrev = !!onPrev && position > 1
  const hasNext = !!onNext && position < total
  const navButton =
    'absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-scrim/40 p-3 text-snow transition-colors hover:bg-scrim/60 hover:text-snow disabled:cursor-not-allowed disabled:opacity-30'
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
        if (e.key === 'ArrowLeft' && hasPrev) {
          e.preventDefault()
          onPrev?.()
        } else if (e.key === 'ArrowRight' && hasNext) {
          e.preventDefault()
          onNext?.()
        }
      }}
      className='animate-in fade-in items-center justify-center bg-scrim/90 p-4 backdrop-blur-sm duration-200 outline-none open:flex'>
      <button
        onClick={onClose}
        aria-label={t('close')}
        className='absolute top-4 right-4 z-10 rounded-full p-3 text-snow transition-colors hover:bg-raised/10 hover:text-snow sm:top-8 sm:right-8'>
        <X className='size-6' />
      </button>

      <div className='flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-ink shadow-md lg:flex-row'>
        {/* Image Section */}
        <div className='relative flex min-h-[50vh] flex-1 items-center justify-center bg-scrim/50 p-4 lg:min-h-0'>
          <GalleryImage
            item={item}
            width={1200}
            height={800}
            className='max-h-[80vh] max-w-full rounded-md object-contain'
          />
          {total > 1 && (
            <>
              <button
                type='button'
                onClick={onPrev}
                disabled={!hasPrev}
                aria-label={t('galleryPrevImage')}
                className={`${navButton} left-3`}>
                <ChevronLeft className='size-6' />
              </button>
              <button
                type='button'
                onClick={onNext}
                disabled={!hasNext}
                aria-label={t('galleryNextImage')}
                className={`${navButton} right-3`}>
                <ChevronRight className='size-6' />
              </button>
              <p
                aria-live='polite'
                className='absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-scrim/50 px-3 py-1 text-sm font-medium text-snow tabular-nums'>
                {t('galleryImagePosition', { position, total })}
              </p>
            </>
          )}
        </div>

        {/* Content Section */}
        <div className='flex max-h-[40vh] w-full flex-col overflow-y-auto bg-raised lg:max-h-none lg:w-96'>
          <div className='flex-1 p-6 sm:p-8'>
            <h2
              id={titleId}
              className='mb-4 text-2xl leading-tight font-semibold text-ink'>
              {item.title}
            </h2>

            {item.event_date && (
              <div className='mb-6 flex items-center gap-2 border-b border-line pb-6 font-medium text-ink-muted'>
                <CalendarDays className='size-4' />
                <span>{dayjs(item.event_date).format('DD/MM/YYYY')}</span>
              </div>
            )}

            {people.length > 0 && (
              <div className='mb-6'>
                <h3 className='mb-2 text-sm font-medium text-ink-muted'>
                  {t('galleryInPhoto')}
                </h3>
                <ul className='flex flex-wrap gap-2'>
                  {people.map((person) => (
                    <li key={person.id}>
                      <Link
                        href={`/dashboard/members/${person.id}`}
                        className='inline-block rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary-soft'>
                        {person.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {item.description ? (
              <div className='prose prose-vui text-ink-muted'>
                <p className='leading-relaxed whitespace-pre-wrap'>
                  {item.description}
                </p>
              </div>
            ) : (
              <p className='text-ink-muted italic'>{t('noDescription')}</p>
            )}
          </div>

          <div className='flex items-center justify-between border-t border-line bg-canvas p-6 text-sm font-medium text-ink-muted'>
            <span>
              {t('addedOn')} {dayjs(item.created_at).format('DD/MM/YYYY')}
            </span>

            {isAdmin && (
              <div className='flex gap-2'>
                <button
                  onClick={() => {
                    onClose()
                    if (onEdit) onEdit(item)
                  }}
                  className='rounded-md bg-sunken/80 px-4 py-2 text-sm font-medium text-ink shadow-sm transition-colors hover:bg-line hover:text-ink'>
                  {t('edit')}
                </button>
                <button
                  onClick={() => onDelete(item)}
                  disabled={isDeleting}
                  className='rounded-md bg-danger-soft px-4 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-50'>
                  {isDeleting ? t('deleting') : t('delete')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  )
}
