import type { ComponentProps } from 'react'

import { cx } from '@/components/ui/vui'

export interface SealProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** One or two short lines, e.g. ['Gia', 'Phả'], '3' or {3}. */
  children: string | number | (string | number)[]
  size?: 'sm' | 'md' | 'lg'
  /** Read in place of the text, e.g. 'Đời thứ 3' for '3'. */
  label?: string
  /** Text beside it already says the same: hide it from screen readers. */
  decorative?: boolean
}

/** Con triện: the red seal of a family book. For identity and generations. */
export function Seal({
  children,
  size = 'md',
  label,
  decorative,
  className,
  ...props
}: SealProps) {
  const lines = Array.isArray(children) ? children : [children]
  return (
    <span
      className={cx('vui-seal', className)}
      data-size={size === 'md' ? undefined : size}
      role={label && !decorative ? 'img' : undefined}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      {...props}>
      <span>
        {lines.map((line, i) => (
          <span key={i}>{line}</span>
        ))}
      </span>
    </span>
  )
}
