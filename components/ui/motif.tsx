import type { ComponentProps } from 'react'

import { cx } from '@/components/ui/vui'

export const MOTIFS = [
  'mai-ngoi',
  'hoa-thi',
  'song-nuoc',
  'hoa-sen',
  'may',
  'hoi-van',
  'tre',
  'trong-dong',
  'trong-dong-dai',
  'gach-bong',
  'tho-cam'
] as const
export type MotifName = (typeof MOTIFS)[number]

export interface MotifProps extends ComponentProps<'div'> {
  name: MotifName
  /** quiet (0.10) behind text, bold (0.35) as pure decoration */
  strength?: 'quiet' | 'bold'
}

/**
 * A traditional motif tiled over its box, painted with the current text
 * colour (set it with a colour class). Needs @homielab/vui/patterns.css.
 */
export function Motif({
  name,
  strength = 'quiet',
  className,
  ...props
}: MotifProps) {
  return (
    <div
      aria-hidden='true'
      data-strength={strength}
      className={cx('vui-motif', `vui-motif-${name}`, className)}
      {...props}
    />
  )
}
