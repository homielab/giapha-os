'use client'

import { Button } from '@homielab/vui-react/button'
import { Checkbox } from '@homielab/vui-react/checkbox'
import { FunnelIcon } from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@homielab/vui-react/popover'
import { useEffect, useState } from 'react'

import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'

import ExportButton from './ExportButton'
import ToolbarHost from './ToolbarHost'

export interface BaseToolbarProps {
  hideDaughtersInLaw: boolean
  setHideDaughtersInLaw: (val: boolean) => void
  hideSonsInLaw: boolean
  setHideSonsInLaw: (val: boolean) => void
  hideDaughters: boolean
  setHideDaughters: (val: boolean) => void
  hideSons: boolean
  setHideSons: (val: boolean) => void
  hideMales: boolean
  setHideMales: (val: boolean) => void
  hideFemales: boolean
  setHideFemales: (val: boolean) => void
  hideExpandButtons?: boolean
  setHideExpandButtons?: (val: boolean) => void
  autoCollapseLevel?: number
  setAutoCollapseLevel?: (val: number) => void
  canEdit?: boolean
  /** Stay where it is rendered (full screen hides the page's toolbar row). */
  inPlace?: boolean
  children?: React.ReactNode
}

export default function BaseToolbar({
  hideDaughtersInLaw,
  setHideDaughtersInLaw,
  hideSonsInLaw,
  setHideSonsInLaw,
  hideDaughters,
  setHideDaughters,
  hideSons,
  setHideSons,
  hideMales,
  setHideMales,
  hideFemales,
  setHideFemales,
  hideExpandButtons,
  setHideExpandButtons,
  autoCollapseLevel,
  setAutoCollapseLevel,
  canEdit,
  inPlace = false,
  children
}: BaseToolbarProps) {
  const { showAvatar, setShowAvatar } = useMemberListView()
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
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant='secondary'
              className='aria-expanded:bg-primary-soft aria-expanded:text-primary'
              icon={<FunnelIcon className='block size-4' />}
              aria-label={t('show')}
              title={t('show')}>
              <span className='hidden sm:inline'>{t('show')}</span>
            </Button>
          }
        />
        <PopoverContent
          align='end'
          aria-label={t('show')}
          className='flex w-56 flex-col gap-3'>
          <div className='text-sm font-medium text-ink-muted'>
            {t('display')}
          </div>
          <Checkbox
            label={t('minimal')}
            checked={!showAvatar}
            onChange={(e) => setShowAvatar(!e.target.checked)}
            fieldClassName='text-sm select-none'
          />
          {setHideExpandButtons && (
            <Checkbox
              label={t('hideExpandCollapse')}
              checked={!!hideExpandButtons}
              onChange={(e) => setHideExpandButtons(e.target.checked)}
              fieldClassName='text-sm select-none'
            />
          )}
          {setAutoCollapseLevel && (
            <Input
              label={t('generations')}
              type='number'
              min={0}
              max={99}
              value={autoCollapseLevel ?? 0}
              onChange={(e) => {
                const val = e.target.valueAsNumber
                setAutoCollapseLevel(Number.isFinite(val) ? val : 0)
              }}
              className='w-16 text-center text-sm'
              fieldClassName='flex-row items-center justify-between gap-2 select-none [&>label]:cursor-pointer [&>label]:text-sm [&>label]:font-normal'
            />
          )}

          <div className='h-px w-full bg-line' aria-hidden='true'></div>
          <div className='text-sm font-medium text-ink-muted'>
            {t('filters')}
          </div>
          <Checkbox
            label={t('hideDaughtersInLaw')}
            checked={hideDaughtersInLaw}
            onChange={(e) => setHideDaughtersInLaw(e.target.checked)}
            fieldClassName='text-sm select-none'
          />
          <Checkbox
            label={t('hideSonsInLaw')}
            checked={hideSonsInLaw}
            onChange={(e) => setHideSonsInLaw(e.target.checked)}
            fieldClassName='text-sm select-none'
          />
          <Checkbox
            label={t('hideDaughters')}
            checked={hideDaughters}
            onChange={(e) => setHideDaughters(e.target.checked)}
            fieldClassName='text-sm select-none'
          />
          <Checkbox
            label={t('hideSons')}
            checked={hideSons}
            onChange={(e) => setHideSons(e.target.checked)}
            fieldClassName='text-sm select-none'
          />
          <Checkbox
            label={t('hideMales')}
            checked={hideMales}
            onChange={(e) => setHideMales(e.target.checked)}
            fieldClassName='text-sm select-none'
          />
          <Checkbox
            label={t('hideFemales')}
            checked={hideFemales}
            onChange={(e) => setHideFemales(e.target.checked)}
            fieldClassName='text-sm select-none'
          />
        </PopoverContent>
      </Popover>

      {/* Export Button */}
      {canEdit && <ExportButton />}
    </div>
  )
  return <ToolbarHost inPlace={inPlace}>{toolbar}</ToolbarHost>
}
