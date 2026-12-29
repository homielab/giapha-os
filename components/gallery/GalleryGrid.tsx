'use client'

import { Card } from '@homielab/vui-react/card'
import { EmptyState } from '@homielab/vui-react/empty-state'
import { CalendarDaysIcon, Maximize2Icon } from '@homielab/vui-react/icons'
import { Tag } from '@homielab/vui-react/tag'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'

import {
  revealOnInteract,
  slideInOnInteract
} from '@/components/gallery/galleryCardReveal'
import GalleryImage from '@/components/gallery/GalleryImage'
import GalleryLightbox from '@/components/gallery/GalleryLightbox'
import { GalleryItemNotDeletedError } from '@/core/gallery/gallery'
import { GalleryItem, Person } from '@/core/types'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { deleteGalleryItem } from '@/services/gallery'
import { idAfterDelete, stepIndex } from '@/utils/galleryNav'

interface GalleryGridProps {
  items: GalleryItem[]
  isAdmin?: boolean
  viewMode?: 'grid' | 'timeline'
  /** Members, to name the tags of the open photo. */
  persons?: Pick<Person, 'id' | 'full_name'>[]
  /** Photo to open in the lightbox at first (from the member page). */
  initialPhotoId?: string | null
  onEdit?: (item: GalleryItem) => void
  onDeleteSuccess?: (id: string) => void
}

export default function GalleryGrid({
  items,
  isAdmin,
  viewMode = 'timeline',
  persons = [],
  initialPhotoId = null,
  onEdit,
  onDeleteSuccess
}: GalleryGridProps) {
  const { t } = useI18n()
  const connector = useConnector()
  const [selectedId, setSelectedId] = useState<string | null>(initialPhotoId)
  const setSelectedItem = (item: GalleryItem | null) =>
    setSelectedId(item ? item.id : null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Group items by year/month for timeline mode
  const timelineGroups = useMemo(() => {
    if (viewMode !== 'timeline') return []

    const datedItems: { item: GalleryItem; year: number; month: number }[] = []
    const undatedItems: GalleryItem[] = []

    items.forEach((item) => {
      if (item.event_date) {
        const d = dayjs(item.event_date)
        datedItems.push({
          item,
          year: d.year(),
          month: d.month() + 1
        })
      } else {
        undatedItems.push(item)
      }
    })

    // Sort dated items descending
    datedItems.sort((a, b) => {
      const timeA = dayjs(a.item.event_date).valueOf()
      const timeB = dayjs(b.item.event_date).valueOf()
      return timeB - timeA
    })

    // Group by Year
    const groupsMap = new Map<number, GalleryItem[]>()
    datedItems.forEach(({ item, year }) => {
      if (!groupsMap.has(year)) {
        groupsMap.set(year, [])
      }
      groupsMap.get(year)!.push(item)
    })

    const groups = Array.from(groupsMap.entries()).map(
      ([year, groupItems]) => ({
        year: String(year),
        items: groupItems
      })
    )

    if (undatedItems.length > 0) {
      groups.push({
        year: t('otherMemories'),
        items: undatedItems
      })
    }

    return groups
  }, [items, viewMode, t])

  // Lightbox order follows what is on screen
  const orderedItems = useMemo(
    () =>
      viewMode === 'timeline'
        ? timelineGroups.flatMap((group) => group.items)
        : items,
    [items, viewMode, timelineGroups]
  )
  const selectedIndex = orderedItems.findIndex((i) => i.id === selectedId)
  const selectedItem = selectedIndex >= 0 ? orderedItems[selectedIndex] : null
  const selectedPeople = useMemo(() => {
    const names = new Map(persons.map((p) => [p.id, p.full_name]))
    return (selectedItem?.person_ids ?? []).flatMap((id) => {
      const name = names.get(id)
      return name ? [{ id, name }] : []
    })
  }, [persons, selectedItem])
  const step = (dir: -1 | 1) => {
    const next = stepIndex(selectedIndex, orderedItems.length, dir)
    if (next !== null) setSelectedId(orderedItems[next].id)
  }

  const handleDelete = async (item: GalleryItem) => {
    if (!confirm(t('deleteImageConfirm'))) return
    setIsDeleting(true)
    try {
      await deleteGalleryItem(connector, item)

      setSelectedId(
        idAfterDelete(
          orderedItems.map((i) => i.id),
          orderedItems.findIndex((i) => i.id === item.id)
        )
      )
      if (onDeleteSuccess) onDeleteSuccess(item.id)
    } catch (err) {
      console.error('Error deleting gallery item', err)
      alert(
        err instanceof GalleryItemNotDeletedError
          ? t('deleteImageNotAllowed')
          : t('deleteImageError')
      )
    } finally {
      setIsDeleting(false)
    }
  }

  if (!items || items.length === 0) {
    return (
      <Card role='none' className='*:block *:p-0'>
        <EmptyState title={t('noImages')} description={t('noImagesHint')} />
      </Card>
    )
  }

  return (
    <>
      {viewMode === 'grid' ? (
        <div className='columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3 xl:columns-4'>
          {items.map((item) => (
            <div
              key={item.id}
              className='group relative cursor-pointer break-inside-avoid overflow-hidden rounded-lg bg-fill shadow-sm transition duration-500 hover:shadow-md'>
              {/* Image */}
              <GalleryImage
                item={item}
                width={800}
                height={600}
                className='w-full object-cover'
                loading='lazy'
              />

              {/* Overlay */}
              <div
                className={`absolute inset-0 flex flex-col justify-end bg-linear-to-t from-scrim/80 via-scrim/20 to-transparent p-5 opacity-0 transition-opacity duration-300 ${revealOnInteract}`}>
                <div
                  className={`translate-y-4 transform transition-transform duration-300 ${slideInOnInteract}`}>
                  <h3 className='mb-1 line-clamp-2 text-lg leading-tight font-semibold text-snow'>
                    {item.title}
                  </h3>
                  {item.event_date && (
                    <p className='flex items-center gap-1.5 text-sm font-medium text-snow'>
                      <CalendarDaysIcon
                        className='size-3.5'
                        aria-hidden='true'
                      />
                      {dayjs(item.event_date).format('DD/MM/YYYY')}
                    </p>
                  )}
                </div>
              </div>

              {/* Top Right Icon */}
              <div
                className={`absolute top-4 right-4 opacity-0 transition-opacity delay-100 duration-300 ${revealOnInteract}`}>
                <div className='rounded-full bg-scrim/40 p-2 text-snow'>
                  <Maximize2Icon className='block size-4' aria-hidden='true' />
                </div>
              </div>

              <button
                type='button'
                aria-label={item.title}
                onClick={() => setSelectedItem(item)}
                className='absolute inset-0 z-10 cursor-pointer rounded-lg ring-focus focus-visible:ring-2'
              />
            </div>
          ))}
        </div>
      ) : (
        /* Timeline View */
        <div className='relative space-y-10 pl-8 before:absolute before:top-3 before:bottom-3 before:left-[11px] before:w-0.5 before:bg-line sm:pl-12 sm:before:left-[19px]'>
          {timelineGroups.map((group) => (
            <div key={group.year} className='relative'>
              {/* Timeline Header Badge */}
              <div className='relative mb-4 flex items-center'>
                {/* Centred on the line: line centre 12px (sm 20px) from the
                    list edge; the item starts at 32px (sm 48px). */}
                <span
                  aria-hidden='true'
                  className='absolute -left-[25px] size-2.5 rounded-full bg-primary ring-4 ring-canvas sm:-left-[33px]'
                />
                <h2 className='font-display text-xl font-semibold text-ink'>
                  {group.year}
                </h2>
              </div>

              {/* Items under this year */}
              <div className='grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3'>
                {group.items.map((item) => (
                  <Card
                    key={item.id}
                    role='none'
                    className='group relative cursor-pointer transition-colors duration-200 *:block *:p-3 hover:border-primary/30'>
                    <div>
                      <div className='relative mb-3 aspect-16/10 overflow-hidden rounded-md bg-fill'>
                        <GalleryImage
                          item={item}
                          width={600}
                          height={400}
                          className='h-full w-full object-cover'
                          loading='lazy'
                        />
                        <div
                          className={`absolute top-2 right-2 rounded-full bg-scrim/40 p-1.5 text-snow opacity-0 transition-opacity ${revealOnInteract}`}>
                          <Maximize2Icon
                            className='block size-3.5'
                            aria-hidden='true'
                          />
                        </div>
                      </div>

                      {item.event_date && (
                        <Tag tone='primary' className='mb-2 gap-1.5'>
                          <CalendarDaysIcon
                            className='size-3'
                            aria-hidden='true'
                          />
                          {dayjs(item.event_date).format('DD/MM/YYYY')}
                        </Tag>
                      )}

                      <h3 className='line-clamp-2 text-base leading-snug font-semibold text-ink transition-colors group-hover:text-primary'>
                        {item.title}
                      </h3>

                      {item.description && (
                        <p className='mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted'>
                          {item.description}
                        </p>
                      )}
                    </div>
                    <button
                      type='button'
                      aria-label={item.title}
                      onClick={() => setSelectedItem(item)}
                      className='absolute inset-0 cursor-pointer rounded-lg ring-focus focus-visible:ring-2'
                    />
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {selectedItem && (
        <GalleryLightbox
          item={selectedItem}
          isAdmin={isAdmin}
          isDeleting={isDeleting}
          people={selectedPeople}
          onClose={() => setSelectedItem(null)}
          onEdit={onEdit}
          onDelete={handleDelete}
          position={selectedIndex + 1}
          total={orderedItems.length}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
        />
      )}
    </>
  )
}
