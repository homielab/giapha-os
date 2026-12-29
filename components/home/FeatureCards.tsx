import { ArrowRightIcon } from '@homielab/vui-react/icons'
import Link from 'next/link'
import type { CSSProperties } from 'react'

import FeatureIcon, {
  type FeatureIconName
} from '@/components/home/FeatureIcon'
import { TREE_VIEW_HREF } from '@/utils/viewMode'

export interface Feature {
  title: string
  description: string
  icon: FeatureIconName
  href: string
}

const CARD =
  'enter group vui-card transition duration-200 hover:-translate-y-0.5 hover:border-line-strong active:translate-y-0'

/** The family tree, the main feature: one wide card above the others. */
export function TreeCard({
  title,
  description
}: {
  title: string
  description: string
}) {
  return (
    <Link
      href={TREE_VIEW_HREF}
      style={{ '--enter-order': 1 } as CSSProperties}
      className={`${CARD} col-span-full flex items-center gap-4 border-line-strong p-5 sm:gap-5 sm:p-6`}>
      <FeatureIcon
        name='tree'
        className='size-18 transition-transform duration-200 group-hover:scale-105 sm:size-20'
      />
      <span className='min-w-0 flex-1'>
        <span className='block font-display text-heading font-semibold text-ink transition-colors group-hover:text-primary'>
          {title}
        </span>
        <span className='mt-1 block text-sm text-ink-muted'>{description}</span>
      </span>
      <ArrowRightIcon
        className='hidden size-5 shrink-0 text-ink-muted transition-transform duration-200 group-hover:translate-x-1 sm:block'
        aria-hidden='true'
      />
    </Link>
  )
}

// Each feature has its own drawing from the home page's set. On phones a card is its icon and title; the
// description shows from `sm` up.
export function FeatureCard({
  feature,
  span,
  order
}: {
  feature: Feature
  /** Grid columns the card takes (`cardSpan`). */
  span: string
  /** Place in the entrance sequence. */
  order: number
}) {
  return (
    <Link
      href={feature.href}
      style={{ '--enter-order': order } as CSSProperties}
      className={`${CARD} ${span} flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:gap-4`}>
      <FeatureIcon
        name={feature.icon}
        className='size-12 transition-transform duration-200 group-hover:scale-110'
      />
      <span className='max-w-full min-w-0'>
        <span className='block text-sm font-semibold wrap-break-word text-ink transition-colors group-hover:text-primary'>
          {feature.title}
        </span>
        <span className='mt-0.5 hidden text-sm text-ink-muted sm:line-clamp-2'>
          {feature.description}
        </span>
      </span>
    </Link>
  )
}
