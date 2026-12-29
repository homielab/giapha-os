'use client'

import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { Tag } from '@homielab/vui-react/tag'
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
    <li>
      <Card
        role='none'
        className='*:flex-row *:flex-wrap *:items-center *:gap-3 *:p-4'>
        <span className='shrink-0 text-ink-muted' aria-hidden='true'>
          {icon}
        </span>
        <div className='min-w-0 flex-1'>
          <p className='font-medium break-words text-ink'>{name}</p>
          <p className='mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted'>
            <span className='break-all'>{where}</span>
            {current && <Tag tone='success'>{t('treeCurrent')}</Tag>}
          </p>
        </div>
        <Button
          variant={current ? 'primary' : 'secondary'}
          onClick={onOpen}
          aria-label={t('treeOpenNamed', { name })}>
          {t('treeOpen')}
        </Button>
        <Button
          variant='quiet'
          icon={removeIcon}
          onClick={onRemove}
          title={removeLabel}
          aria-label={removeLabel}
        />
      </Card>
    </li>
  )
}
