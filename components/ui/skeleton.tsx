import type { ComponentProps, CSSProperties } from 'react'

import { cx } from '@/components/ui/vui'

export interface SkeletonProps extends ComponentProps<'span'> {
  shape?: 'block' | 'text' | 'circle'
  width?: CSSProperties['width']
  /** Height of the block, or of each line. */
  height?: CSSProperties['height']
  /** Text lines to draw (shape="text"); the last one is shorter. */
  lines?: number
}

/**
 * The shape of content on its way. Hidden from screen readers: put aria-busy="true" and a
 * vui-sr-only "Đang tải…" on the region that is loading.
 */
export function Skeleton({
  shape = 'block',
  width,
  height,
  lines = 1,
  className,
  style,
  ...props
}: SkeletonProps) {
  if (shape === 'text' && lines > 1) {
    return (
      <span
        aria-hidden='true'
        className={cx('vui-skeleton-lines', className)}
        style={style}
        {...props}>
        {Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            className='vui-skeleton'
            data-shape='text'
            style={{ width: i === lines - 1 ? '60%' : width, height }}
          />
        ))}
      </span>
    )
  }
  return (
    <span
      aria-hidden='true'
      className={cx('vui-skeleton', className)}
      data-shape={shape === 'block' ? undefined : shape}
      style={{ width, height, ...style }}
      {...props}
    />
  )
}
