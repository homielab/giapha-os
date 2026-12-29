import type { BookIndexItem } from '@/core/tree/bookIndex'

import { BOOK_LINK } from './BookPerson'

/**
 * The index of names that closes the book: each member with the number of the
 * entry describing them. Entry numbers, not page numbers, so it is right on
 * every paper size and in every browser.
 */
export default function BookIndex({ items }: { items: BookIndexItem[] }) {
  return (
    <ul className='mt-6 gap-x-10 sm:columns-2 print:columns-2'>
      {items.map((item) => (
        <li key={item.id} className='flex items-baseline gap-2'>
          <a href={`#person-${item.id}`} className={BOOK_LINK}>
            {item.name}
          </a>
          <span
            aria-hidden='true'
            className='min-w-4 flex-1 border-b border-dotted border-line-strong'
          />
          <span className='text-ink-muted tabular-nums'>{item.number}</span>
        </li>
      ))}
    </ul>
  )
}
