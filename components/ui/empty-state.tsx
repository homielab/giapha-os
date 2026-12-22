import type { ComponentProps, ReactNode } from 'react'

import { Lotus } from '@/components/ui/lotus'
import { cx } from '@/components/ui/vui'

export interface EmptyStateProps extends Omit<ComponentProps<'div'>, 'title'> {
  title: ReactNode
  description?: ReactNode
  /** One or two buttons: the way out of the empty state. */
  actions?: ReactNode
  /** Replaces the small lotus. Decoration only: hidden from screen readers. Pass null for none. */
  art?: ReactNode
  /** Heading level of the title. */
  headingLevel?: 2 | 3 | 4
}

/** Nothing here yet, and what to do about it. */
export function EmptyState({
  title,
  description,
  actions,
  art,
  headingLevel = 3,
  className,
  ...props
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const
  return (
    <div className={cx('vui-empty', className)} {...props}>
      {art !== null && (
        <div className='vui-empty-art' aria-hidden='true'>
          {art ?? <Lotus simple />}
        </div>
      )}
      <Heading className='vui-empty-title'>{title}</Heading>
      {description && <p className='vui-empty-text'>{description}</p>}
      {actions && <div className='vui-empty-actions'>{actions}</div>}
    </div>
  )
}
