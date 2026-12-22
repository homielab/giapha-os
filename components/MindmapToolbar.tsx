'use client'

import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react'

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
    <div className='vui-join'>
      <button
        type='button'
        onClick={() => setExpandSignal({ type: 'collapse', ts: Date.now() })}
        className='vui-btn'
        data-variant='secondary'
        aria-label={collapseLabel}
        title={collapseLabel}>
        <ChevronsDownUp className='size-4' aria-hidden='true' />
        <span className='hidden sm:inline'>{t('collapse')}</span>
      </button>
      <button
        type='button'
        onClick={() => setExpandSignal({ type: 'expand', ts: Date.now() })}
        className='vui-btn'
        data-variant='secondary'
        aria-label={expandLabel}
        title={expandLabel}>
        <ChevronsUpDown className='size-4' aria-hidden='true' />
        <span className='hidden sm:inline'>{t('expand')}</span>
      </button>
    </div>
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
