'use client'

import { Button } from '@homielab/vui-react/button'
import { FunnelIcon } from '@homielab/vui-react/icons'
import { useEffect, useState } from 'react'

import LazyPopup from '@/components/layout/LazyPopup'
import { treeShowPanel } from '@/components/lazyParts'
import { useI18n } from '@/lib/i18n/useI18n'

import ExportButton from './ExportButton'
import ToolbarHost from './ToolbarHost'
import type { TreeShowProps } from './TreeShowPanel'

export interface BaseToolbarProps extends TreeShowProps {
  canEdit?: boolean
  /** Stay where it is rendered (full screen hides the page's toolbar row). */
  inPlace?: boolean
  children?: React.ReactNode
}

export default function BaseToolbar({
  canEdit,
  inPlace = false,
  children,
  ...show
}: BaseToolbarProps) {
  const { t } = useI18n()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // defer state init to avoid hydration mismatch checks with strict mode
    const timer = setTimeout(() => setMounted(true), 0)
    return () => clearTimeout(timer)
  }, [])

  if (!mounted) return null

  const toolbar = (
    <div className='flex w-max max-w-full flex-wrap items-center justify-center gap-2'>
      {/* Custom Controls (Zoom or Expand/Collapse) */}
      {children}

      {/* Filters */}
      <LazyPopup
        part={treeShowPanel}
        props={show}
        popup='dialog'
        label={t('show')}
        trigger={(loading) => (
          <Button
            variant='secondary'
            loading={loading}
            className='aria-expanded:bg-primary-soft aria-expanded:text-primary'
            icon={<FunnelIcon className='block size-4' />}
            aria-label={t('show')}
            title={t('show')}>
            <span className='hidden sm:inline'>{t('show')}</span>
          </Button>
        )}
      />

      {/* Export Button */}
      {canEdit && <ExportButton />}
    </div>
  )
  return <ToolbarHost inPlace={inPlace}>{toolbar}</ToolbarHost>
}
