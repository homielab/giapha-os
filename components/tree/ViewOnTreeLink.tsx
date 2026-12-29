'use client'

import { NetworkIcon } from '@homielab/vui-react/icons'
import Link from 'next/link'

import { useI18n } from '@/lib/i18n/useI18n'
import { treeViewHref } from '@/utils/viewMode'

interface ViewOnTreeLinkProps {
  personId: string
  className?: string
  /** vui button look (with className 'vui-btn'). */
  'data-variant'?: 'secondary' | 'quiet'
  /** Icon only on small screens; the label still names the link. */
  compact?: boolean
}

/** Opens the family tree rooted at this person. */
export default function ViewOnTreeLink({
  personId,
  className,
  'data-variant': variant,
  compact = false
}: ViewOnTreeLinkProps) {
  const { t } = useI18n()
  const label = t('viewOnTree')
  return (
    <Link
      href={treeViewHref(personId)}
      className={className}
      data-variant={variant}
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}>
      <NetworkIcon className='size-4' aria-hidden='true' />
      {compact ? <span className='hidden sm:inline'>{label}</span> : label}
    </Link>
  )
}
