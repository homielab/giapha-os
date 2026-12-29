import { cx } from '@homielab/vui-react/vui'
import type { ComponentProps, ComponentType } from 'react'

export interface IconProps extends Omit<ComponentProps<'svg'>, 'children'> {
  /** Width and height in pixels or a CSS length, when no `size-*` class sets them. */
  size?: number | string
  /** The accessible name. Without it the icon is decoration, hidden from screen readers. */
  label?: string
}

export type IconComponent = ComponentType<IconProps>

export interface IconBaseProps extends IconProps {
  /** The drawing: one path on a 24 × 24 grid. */
  d: string
}

/** Small icons get a heavier line, so it does not fade: 1.75 at 16px, 2 at 14px. */
function lineWidth(size: number | string, className?: string) {
  const step = className?.match(/(?:^|\s)size-([\d.]+)(?=\s|$)/)?.[1]
  const px = step ? Number(step) * 4 : size
  return typeof px === 'number' ? Math.max(1.5, 28 / px) : 1.5
}

/**
 * The frame every interface icon shares. Unlike the one in Vietnam UI it leaves out the
 * `vui-icon` class, whose `inline-block` would undo `mx-auto` and block layout, and reads
 * the line width from the `size-*` class too.
 */
export function Icon({
  d,
  size = '1.25em',
  label,
  className,
  ...props
}: IconBaseProps) {
  return (
    <svg
      viewBox='0 0 24 24'
      width={size}
      height={size}
      fill='none'
      stroke='currentColor'
      strokeWidth={lineWidth(size, className)}
      strokeLinecap='round'
      strokeLinejoin='round'
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable='false'
      className={cx('shrink-0', className)}
      {...props}>
      <path d={d} />
    </svg>
  )
}

/** Makes an icon component from a drawing, as the ones in `icons` are made. */
export function createIcon(name: string, d: string) {
  const NamedIcon = (props: IconProps) => <Icon d={d} {...props} />
  NamedIcon.displayName = name
  return NamedIcon
}
