'use client'

import { AnimatePresence, m } from 'framer-motion'
import { Filter } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'
import { disclosureButtonProps } from '@/utils/a11y'

import ExportButton from './ExportButton'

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
  const [showFilters, setShowFilters] = useState(false)
  const filtersPanelId = useId()
  const filtersRef = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // defer state init to avoid hydration mismatch checks with strict mode
    const timer = setTimeout(() => setMounted(true), 0)

    const handleClickOutside = (event: MouseEvent) => {
      if (
        filtersRef.current &&
        !filtersRef.current.contains(event.target as Node)
      ) {
        setShowFilters(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  if (!mounted) return null

  const toolbar = (
    <div
      className='flex w-max max-w-full flex-wrap items-center justify-center gap-2'
      ref={filtersRef}>
      {/* Custom Controls (Zoom or Expand/Collapse) */}
      {children}

      {/* Filters */}
      <div className='relative'>
        <button
          type='button'
          {...disclosureButtonProps(t('show'), showFilters, filtersPanelId)}
          onClick={() => setShowFilters(!showFilters)}
          className='vui-btn aria-expanded:bg-primary-soft aria-expanded:text-primary'
          data-variant='secondary'>
          <Filter className='size-4' aria-hidden='true' />
          <span className='hidden sm:inline'>{t('show')}</span>
        </button>

        <AnimatePresence>
          {showFilters && (
            <m.div
              id={filtersPanelId}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className='vui-menu absolute top-full right-0 z-50 mt-2 flex w-56 flex-col gap-3 p-4'>
              <div className='text-sm font-medium text-ink-muted'>
                {t('display')}
              </div>
              <label className='vui-check text-sm select-none'>
                <input
                  type='checkbox'
                  checked={!showAvatar}
                  onChange={(e) => setShowAvatar(!e.target.checked)}
                  className='vui-checkbox'
                />
                {t('minimal')}
              </label>
              {setHideExpandButtons && (
                <label className='vui-check text-sm select-none'>
                  <input
                    type='checkbox'
                    checked={!!hideExpandButtons}
                    onChange={(e) => setHideExpandButtons(e.target.checked)}
                    className='vui-checkbox'
                  />
                  {t('hideExpandCollapse')}
                </label>
              )}
              {setAutoCollapseLevel && (
                <label className='flex cursor-pointer items-center justify-between gap-2 text-sm text-ink select-none'>
                  <span>{t('generations')}</span>
                  <input
                    type='number'
                    min={0}
                    max={99}
                    value={autoCollapseLevel ?? 0}
                    onChange={(e) => {
                      const val = e.target.valueAsNumber
                      setAutoCollapseLevel(Number.isFinite(val) ? val : 0)
                    }}
                    className='vui-input w-16 text-center text-sm'
                  />
                </label>
              )}

              <div className='h-px w-full bg-line' aria-hidden='true'></div>
              <div className='text-sm font-medium text-ink-muted'>
                {t('filters')}
              </div>
              <label className='vui-check text-sm select-none'>
                <input
                  type='checkbox'
                  checked={hideDaughtersInLaw}
                  onChange={(e) => setHideDaughtersInLaw(e.target.checked)}
                  className='vui-checkbox'
                />
                {t('hideDaughtersInLaw')}
              </label>
              <label className='vui-check text-sm select-none'>
                <input
                  type='checkbox'
                  checked={hideSonsInLaw}
                  onChange={(e) => setHideSonsInLaw(e.target.checked)}
                  className='vui-checkbox'
                />
                {t('hideSonsInLaw')}
              </label>
              <label className='vui-check text-sm select-none'>
                <input
                  type='checkbox'
                  checked={hideDaughters}
                  onChange={(e) => setHideDaughters(e.target.checked)}
                  className='vui-checkbox'
                />
                {t('hideDaughters')}
              </label>
              <label className='vui-check text-sm select-none'>
                <input
                  type='checkbox'
                  checked={hideSons}
                  onChange={(e) => setHideSons(e.target.checked)}
                  className='vui-checkbox'
                />
                {t('hideSons')}
              </label>
              <label className='vui-check text-sm select-none'>
                <input
                  type='checkbox'
                  checked={hideMales}
                  onChange={(e) => setHideMales(e.target.checked)}
                  className='vui-checkbox'
                />
                {t('hideMales')}
              </label>
              <label className='vui-check text-sm select-none'>
                <input
                  type='checkbox'
                  checked={hideFemales}
                  onChange={(e) => setHideFemales(e.target.checked)}
                  className='vui-checkbox'
                />
                {t('hideFemales')}
              </label>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      {/* Export Button */}
      {canEdit && <ExportButton />}
    </div>
  )
  if (inPlace) return toolbar

  const portalNode =
    typeof document !== 'undefined'
      ? document.getElementById('tree-toolbar-portal')
      : null
  if (!portalNode) return null

  return createPortal(toolbar, portalNode)
}
