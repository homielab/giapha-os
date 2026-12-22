'use client'

import { m } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

export interface BookContentsItem {
  /** Id of the section it jumps to. */
  id: string
  label: string
  count: string
}

/**
 * Contents of the family book: a column that stays beside the text on wide
 * screens, a strip under the header on small ones. The section being read is
 * marked. The printed book has its own list on the cover.
 */
export default function BookContents({ items }: { items: BookContentsItem[] }) {
  const { t } = useI18n()
  const [current, setCurrent] = useState(items[0]?.id)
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

  // Keep the marked item in view inside the strip, without moving the page.
  useEffect(() => {
    const list = listRef.current
    const item = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list || !item) return
    list.scrollTo({
      left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2,
      top: item.offsetTop - (list.clientHeight - item.offsetHeight) / 2,
      behavior: 'smooth'
    })
  }, [current])

  return (
    <nav
      aria-label={t('lineageBookToc')}
      className='sticky top-16 z-20 -mx-4 border-b border-line bg-canvas px-4 sm:-mx-6 sm:px-6 lg:top-24 lg:mx-0 lg:self-start lg:border-0 lg:px-0 print:hidden'>
      <p className='mb-2 hidden px-3 text-sm font-semibold text-ink lg:block'>
        {t('lineageBookToc')}
      </p>
      <ul
        ref={listRef}
        className='relative flex gap-1 overflow-x-auto py-2 lg:max-h-[calc(100dvh-10rem)] lg:flex-col lg:overflow-y-auto lg:py-0'>
        {items.map((item) => {
          const isCurrent = item.id === current
          return (
            <li key={item.id} className='shrink-0'>
              <a
                href={`#${item.id}`}
                aria-current={isCurrent ? 'location' : undefined}
                className={`relative flex min-h-10 items-center justify-between gap-3 rounded-md px-3 text-sm whitespace-nowrap transition-colors ${
                  isCurrent
                    ? 'font-semibold text-primary'
                    : 'text-ink-muted hover:text-ink'
                }`}>
                {isCurrent && (
                  <m.span
                    layoutId='book-contents-current'
                    aria-hidden='true'
                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                    className='absolute inset-0 rounded-md bg-primary-soft'
                  />
                )}
                <span className='relative'>{item.label}</span>
                <span className='relative font-normal text-ink-muted tabular-nums'>
                  {item.count}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
