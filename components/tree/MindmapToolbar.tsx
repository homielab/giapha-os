'use client'

import { Button } from '@homielab/vui-react/button'
import {
  ChevronsDownUpIcon,
  ChevronsUpDownIcon
} from '@homielab/vui-react/icons'
import { Join } from '@homielab/vui-react/join'

import { useI18n } from '@/lib/i18n/useI18n'

import BaseToolbar, { type BaseToolbarProps } from './BaseToolbar'

interface MindmapToolbarProps extends BaseToolbarProps {
  setExpandSignal: (val: { type: 'expand' | 'collapse'; ts: number }) => void
}

export function MindmapExpandControls({
  setExpandSignal
}: Pick<MindmapToolbarProps, 'setExpandSignal'>) {
  const { t } = useI18n()
  const collapseLabel = `${t('collapse')} ${t('all')}`
  const expandLabel = `${t('expand')} ${t('all')}`

  return (
    <Join>
      <Button
        variant='secondary'
        icon={<ChevronsDownUpIcon className='block size-4' />}
        onClick={() => setExpandSignal({ type: 'collapse', ts: Date.now() })}
        aria-label={collapseLabel}
        title={collapseLabel}>
        <span className='hidden sm:inline'>{t('collapse')}</span>
      </Button>
      <Button
        variant='secondary'
        icon={<ChevronsUpDownIcon className='block size-4' />}
        onClick={() => setExpandSignal({ type: 'expand', ts: Date.now() })}
        aria-label={expandLabel}
        title={expandLabel}>
        <span className='hidden sm:inline'>{t('expand')}</span>
      </Button>
    </Join>
  )
}

export default function MindmapToolbar({
  setExpandSignal,
  ...baseProps
}: MindmapToolbarProps) {
  return (
    <BaseToolbar {...baseProps}>
      <MindmapExpandControls setExpandSignal={setExpandSignal} />
    </BaseToolbar>
  )
}
