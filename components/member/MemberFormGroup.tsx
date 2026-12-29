import { ChevronDownIcon } from '@homielab/vui-react/icons'
import type { ReactNode } from 'react'

interface MemberFormGroupProps {
  title: string
  /** One level below the title of the page or dialog the form is in. */
  heading: 'h2' | 'h3'
  /** Names what the group holds; shown while it is closed. */
  hint: string
  tag?: ReactNode
  /**
   * Read when the form opens. Afterwards the reader (or an error in one of
   * its fields) opens and closes the group, so pass a value that does not
   * change while the form is on screen.
   */
  defaultOpen: boolean
  children: ReactNode
}

/** A group of rarely used fields of the member form, closed until needed. */
export default function MemberFormGroup({
  title,
  heading: Heading,
  hint,
  tag,
  defaultOpen,
  children
}: MemberFormGroupProps) {
  return (
    <details className='group/fields vui-card' open={defaultOpen}>
      <summary className='flex cursor-pointer list-none items-center gap-3 rounded-lg px-5 py-4 sm:px-8 [&::-webkit-details-marker]:hidden'>
        <span className='min-w-0 flex-1'>
          <span className='flex flex-wrap items-center gap-2'>
            <Heading className='font-display text-lg font-semibold text-ink'>
              {title}
            </Heading>
            {tag}
          </span>
          <span className='block truncate text-small text-ink-muted group-open/fields:hidden'>
            {hint}
          </span>
        </span>
        <ChevronDownIcon
          className='size-5 shrink-0 text-ink-muted transition-transform group-open/fields:rotate-180 motion-reduce:transition-none'
          aria-hidden='true'
        />
      </summary>
      <div className='px-5 pt-1 pb-5 sm:px-8 sm:pb-8'>{children}</div>
    </details>
  )
}
