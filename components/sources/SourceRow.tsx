'use client'

import type { ReactNode } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

/** One line of "My family trees": a tree of this device, or a family site. */
export default function SourceRow({
  icon,
  name,
  where,
  current,
  onOpen,
  removeLabel,
  removeIcon,
  onRemove
}: {
  icon: ReactNode
  name: string
  /** Where the tree lives, in a few words. */
  where: string
  /** The tree in use. */
  current: boolean
  onOpen: () => void
  removeLabel: string
  removeIcon: ReactNode
  onRemove: () => void
}) {
  const { t } = useI18n()
  return (
    <li className='vui-card flex flex-wrap items-center gap-3 p-4'>
      <span className='shrink-0 text-ink-muted' aria-hidden='true'>
        {icon}
      </span>
      <div className='min-w-0 flex-1'>
        <p className='font-medium break-words text-ink'>{name}</p>
        <p className='mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted'>
          <span className='break-all'>{where}</span>
          {current && (
            <span className='vui-tag' data-tone='success'>
              {t('treeCurrent')}
            </span>
          )}
        </p>
      </div>
      <button
        type='button'
        onClick={onOpen}
        aria-label={t('treeOpenNamed', { name })}
        className='vui-btn'
        data-variant={current ? 'primary' : 'secondary'}>
        {t('treeOpen')}
      </button>
      <button
        type='button'
        onClick={onRemove}
        title={removeLabel}
        aria-label={removeLabel}
        className='vui-btn'
        data-variant='quiet'
        data-icon>
        {removeIcon}
      </button>
    </li>
  )
}
