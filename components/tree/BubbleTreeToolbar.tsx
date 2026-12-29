'use client'

import {
  Maximize2Icon,
  Minimize2Icon,
  MinusIcon,
  PlusIcon,
  ScanIcon
} from '@homielab/vui-react/icons'
import type { ZoomBehavior } from 'd3-zoom'
import type { CSSProperties, RefObject } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

interface BubbleTreeToolbarProps {
  containerRef: RefObject<HTMLDivElement | null>
  zoomRef: RefObject<ZoomBehavior<SVGSVGElement, unknown> | null>
  zoomLevel: number
  isFullscreen: boolean
  onZoomChange: (nextLevel: number) => void
  onResetZoom: () => void
  /** Left out where the browser has no full screen: no button then. */
  onToggleFullscreen?: () => void
}

export default function BubbleTreeToolbar({
  zoomLevel,
  isFullscreen,
  onZoomChange,
  onResetZoom,
  onToggleFullscreen
}: BubbleTreeToolbarProps) {
  const { t } = useI18n()
  return (
    <div className='flex h-10 items-center gap-1 rounded-md border border-line-strong bg-raised px-1'>
      <button
        type='button'
        onClick={() => onZoomChange(Math.max(0.1, zoomLevel - 0.1))}
        className='vui-btn'
        data-variant='quiet'
        data-size='sm'
        data-icon
        aria-label={t('zoomOut')}
        title={t('zoomOut')}>
        <MinusIcon className='size-4' aria-hidden='true' />
      </button>
      <input
        type='range'
        min='0.1'
        max='4'
        step='0.1'
        value={zoomLevel}
        onChange={(event) => onZoomChange(Number(event.currentTarget.value))}
        className='vui-slider w-20 sm:w-28'
        style={
          {
            '--vui-slider-fill': `${((zoomLevel - 0.1) / 3.9) * 100}%`
          } as CSSProperties
        }
        aria-label={t('zoomLevel')}
        title={t('zoomLevel')}
      />
      <span className='w-10 text-center text-sm font-medium text-ink-muted tabular-nums'>
        {Math.round(zoomLevel * 100)}%
      </span>
      <button
        type='button'
        onClick={() => onZoomChange(Math.min(4, zoomLevel + 0.1))}
        className='vui-btn'
        data-variant='quiet'
        data-size='sm'
        data-icon
        aria-label={t('zoomIn')}
        title={t('zoomIn')}>
        <PlusIcon className='size-4' aria-hidden='true' />
      </button>
      <div className='mx-0.5 h-5 w-px bg-line' aria-hidden='true' />
      <button
        type='button'
        onClick={onResetZoom}
        className='vui-btn'
        data-variant='quiet'
        data-size='sm'
        data-icon
        aria-label={t('resetZoomLevel')}
        title={t('resetZoomLevel')}>
        <ScanIcon className='size-4' aria-hidden='true' />
      </button>
      {onToggleFullscreen && (
        <>
          <div className='mx-0.5 h-5 w-px bg-line' aria-hidden='true' />
          <button
            type='button'
            onClick={onToggleFullscreen}
            className='vui-btn'
            data-variant='quiet'
            data-size='sm'
            data-icon
            aria-label={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
            aria-pressed={isFullscreen}
            title={isFullscreen ? t('exitFullscreen') : t('fullscreen')}>
            {isFullscreen ? (
              <Minimize2Icon className='size-4' aria-hidden='true' />
            ) : (
              <Maximize2Icon className='size-4' aria-hidden='true' />
            )}
          </button>
        </>
      )}
    </div>
  )
}
