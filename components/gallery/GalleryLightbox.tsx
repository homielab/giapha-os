'use client'

import { Button } from '@homielab/vui-react/button'
import { Dialog, DialogContent, DialogTitle } from '@homielab/vui-react/dialog'
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon
} from '@homielab/vui-react/icons'
import dayjs from 'dayjs'
import Link from 'next/link'

import GalleryImage from '@/components/gallery/GalleryImage'
import { GalleryItem } from '@/core/types'
import { useDialogClose } from '@/hooks/useDialogClose'
import { useI18n } from '@/lib/i18n/useI18n'
import { memberHref } from '@/utils/memberLinks'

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
  const onOpenChange = useDialogClose(true, onClose)
  const hasPrev = !!onPrev && position > 1
  const hasNext = !!onNext && position < total
  const navButton =
    'absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-scrim/40 p-3 text-snow transition-colors hover:bg-scrim/60 disabled:cursor-not-allowed disabled:opacity-30'
  return (
    <Dialog open disablePointerDismissal onOpenChange={onOpenChange}>
      {/* The box fills the screen and paints its own dark layer around the photo */}
      <DialogContent
        closeLabel={null}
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
        className='flex h-full max-h-none w-full items-center justify-center rounded-none border-0 bg-scrim/90 p-4 before:hidden'>
        <button
          type='button'
          onClick={onClose}
          aria-label={t('close')}
          title={t('close')}
          className='absolute top-4 right-4 z-10 rounded-full bg-scrim/40 p-3 text-snow transition-colors hover:bg-scrim/60 sm:top-8 sm:right-8'>
          <XIcon className='block size-6' aria-hidden='true' />
        </button>

        <div className='flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg bg-scrim shadow-md lg:flex-row'>
          {/* Image Section */}
          <div className='relative flex min-h-[50vh] flex-1 items-center justify-center bg-scrim p-4 lg:min-h-0'>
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
                  title={t('galleryPrevImage')}
                  className={`${navButton} left-3`}>
                  <ChevronLeftIcon
                    className='block size-6'
                    aria-hidden='true'
                  />
                </button>
                <button
                  type='button'
                  onClick={onNext}
                  disabled={!hasNext}
                  aria-label={t('galleryNextImage')}
                  title={t('galleryNextImage')}
                  className={`${navButton} right-3`}>
                  <ChevronRightIcon
                    className='block size-6'
                    aria-hidden='true'
                  />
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
              <DialogTitle className='mr-0 mb-4 font-display text-2xl leading-tight font-semibold text-ink'>
                {item.title}
              </DialogTitle>

              {item.event_date && (
                <div className='mb-6 flex items-center gap-2 border-b border-line pb-6 text-sm font-medium text-ink-muted'>
                  <CalendarDaysIcon className='size-4' aria-hidden='true' />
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
                          href={memberHref(person.id)}
                          className='inline-block rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-primary hover:underline'>
                          {person.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.description ? (
                <div className='text-sm text-ink-muted'>
                  <p className='leading-relaxed whitespace-pre-wrap'>
                    {item.description}
                  </p>
                </div>
              ) : (
                <p className='text-sm text-ink-muted italic'>
                  {t('noDescription')}
                </p>
              )}
            </div>

            <div className='flex items-center justify-between border-t border-line bg-fill p-6 text-sm font-medium text-ink-muted'>
              <span>
                {t('addedOn')} {dayjs(item.created_at).format('DD/MM/YYYY')}
              </span>

              {isAdmin && (
                <div className='flex gap-2'>
                  <Button
                    variant='secondary'
                    size='sm'
                    onClick={() => {
                      onClose()
                      if (onEdit) onEdit(item)
                    }}>
                    {t('edit')}
                  </Button>
                  <Button
                    variant='danger'
                    size='sm'
                    onClick={() => onDelete(item)}
                    loading={isDeleting}>
                    {isDeleting ? t('deleting') : t('delete')}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
