import type { ComponentProps } from 'react'

import { LOTUS_PATHS as P } from '@/components/ui/lotus-paths'
import { cx } from '@/components/ui/vui'

export interface LotusProps extends ComponentProps<'svg'> {
  /** Open into place once on load (respects reduced motion). */
  animate?: boolean
  /** Keep đỏ son in dark mode too (default: gold leaf in dark). */
  alwaysSon?: boolean
  /** Fewer lines and thicker strokes, for sizes under about 200px. */
  simple?: boolean
  /** Name it when it means something, e.g. as a logo. Without a name it is decoration, hidden from screen readers. */
  label?: string
}

const GROUND = 'var(--vui-lotus-ground)'

/**
 * Hoa sen seen from above: the one bold element of a screen. Đỏ son on men
 * ngọc, gold leaf on sơn mài. Use it large (500px+), bleeding off an edge;
 * on phones about 120vw, below the top bar, with no control on it.
 * Set `--vui-lotus-ground` to the background it sits on (default: canvas).
 */
export function Lotus({
  animate,
  alwaysSon,
  simple,
  label,
  className,
  ...props
}: LotusProps) {
  const line = simple ? 18 : 3
  const name = label ?? props['aria-label']
  return (
    <svg
      viewBox='-420 -420 840 840'
      role={name ? 'img' : undefined}
      aria-label={name}
      aria-hidden={name ? undefined : true}
      focusable='false'
      className={cx(
        'vui-lotus',
        animate && 'vui-lotus-bloom',
        alwaysSon && 'vui-lotus-son',
        className
      )}
      {...props}>
      {P.rings.map((ring, i) => (
        <g key={i}>
          <path d={ring.petals} fill={GROUND} />
          <path
            d={ring.petals}
            fill='currentColor'
            fillOpacity={0.1}
            stroke='currentColor'
            strokeWidth={line}
            strokeLinejoin='round'
          />
          {!simple && (
            <path
              d={ring.veins}
              fill='none'
              stroke='currentColor'
              strokeWidth={1.6}
              strokeLinecap='round'
              strokeOpacity={0.7}
            />
          )}
        </g>
      ))}
      {!simple && (
        <>
          <path d={P.stamenGround} fill={GROUND} />
          <path
            d={P.stamens}
            stroke='currentColor'
            strokeWidth={2.4}
            strokeLinecap='round'
          />
          <path d={P.anthers} fill='currentColor' />
        </>
      )}
      <path d={P.pod} fill={GROUND} />
      <path
        d={P.pod}
        fill='currentColor'
        fillOpacity={0.16}
        stroke='currentColor'
        strokeWidth={line}
      />
      <path d={simple ? P.iconSeeds : P.seeds} fill='currentColor' />
    </svg>
  )
}
