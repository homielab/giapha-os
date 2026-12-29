'use client'

import { Button } from '@homielab/vui-react/button'
import { ListIcon } from '@homielab/vui-react/icons'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@homielab/vui-react/popover'
import { useEffect, useRef, useState } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

export interface BookContentsItem {
  /** Id of the section it jumps to. */
  id: string
  label: string
  count: string
}

/**
 * Contents of the family book: a quiet column that stays beside the sheet on
 * wide screens, a "Contents" button under the header on small ones. The
 * chapter being read is marked. The book has its own contents page too.
 */
export default function BookContents({ items }: { items: BookContentsItem[] }) {
  const { t } = useI18n()
  const [current, setCurrent] = useState(items[0]?.id)
  const [isOpen, setIsOpen] = useState(false)
  const barRef = useRef<HTMLElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const ids = items.map((item) => item.id).join(' ')

  useEffect(() => {
    const order = ids.split(' ')
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        }
        const first = order.find((id) => visible.has(id))
        if (first) setCurrent(first)
      },
      // A line about a third down the screen: the section crossing it is read.
      { rootMargin: '-30% 0px -69% 0px' }
    )
    for (const id of order) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [ids])

  // Keep the marked item in view inside a long list, without moving the page.
  useEffect(() => {
    const list = listRef.current
    const item = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list || !item) return
    list.scrollTo({
      top: item.offsetTop - (list.clientHeight - item.offsetHeight) / 2,
      behavior: 'smooth'
    })
  }, [current])

  const links = items.map((item) => {
    const isCurrent = item.id === current
    return (
      <li key={item.id}>
        <a
          href={`#${item.id}`}
          onClick={() => setIsOpen(false)}
          aria-current={isCurrent ? 'location' : undefined}
          className={`flex min-h-10 items-center justify-between gap-3 px-3 text-sm transition-colors lg:-ml-px lg:border-l-2 ${
            isCurrent
              ? 'border-primary font-semibold text-ink'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}>
          <span>{item.label}</span>
          <span className='font-normal text-ink-muted tabular-nums'>
            {item.count}
          </span>
        </a>
      </li>
    )
  })

  return (
    <nav
      ref={barRef}
      aria-label={t('lineageBookToc')}
      className='sticky top-16 z-20 -mx-4 border-b border-line bg-canvas px-4 py-2 sm:-mx-6 sm:px-6 lg:top-24 lg:mx-0 lg:self-start lg:border-0 lg:bg-transparent lg:p-0 print:hidden'>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger
          render={
            <Button
              variant='secondary'
              className='w-full justify-between lg:hidden'>
              <span className='flex shrink-0 items-center gap-2'>
                <ListIcon className='size-4' aria-hidden='true' />
                {t('lineageBookToc')}
              </span>
              <span className='min-w-0 truncate font-normal text-ink-muted'>
                {items.find((item) => item.id === current)?.label}
              </span>
            </Button>
          }
        />
        {/* As wide as the bar it hangs from */}
        <PopoverContent
          anchor={barRef}
          sideOffset={0}
          collisionPadding={0}
          aria-label={t('lineageBookToc')}
          className='max-h-[60dvh] w-(--anchor-width) max-w-none overflow-y-auto rounded-none border-x-0 border-t-0 px-1 py-2 sm:px-3 lg:hidden print:hidden'>
          <ul>{links}</ul>
        </PopoverContent>
      </Popover>
      <p className='mb-2 hidden px-3 text-small font-semibold text-ink-muted lg:block'>
        {t('lineageBookToc')}
      </p>
      <ul
        ref={listRef}
        className='relative hidden max-h-[calc(100dvh-10rem)] overflow-y-auto border-l border-line lg:block'>
        {links}
      </ul>
    </nav>
  )
}
