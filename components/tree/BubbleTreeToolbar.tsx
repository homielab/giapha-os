'use client'

import { Button } from '@homielab/vui-react/button'
import {
  Maximize2Icon,
  Minimize2Icon,
  MinusIcon,
  PlusIcon,
  ScanIcon
} from '@homielab/vui-react/icons'
import { Slider } from '@homielab/vui-react/slider'
import type { ZoomBehavior } from 'd3-zoom'
import type { RefObject } from 'react'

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
      <Button
        variant='quiet'
        size='sm'
        icon={<MinusIcon className='block size-4' />}
        onClick={() => onZoomChange(Math.max(0.1, zoomLevel - 0.1))}
        aria-label={t('zoomOut')}
        title={t('zoomOut')}
      />
      <Slider
        label={t('zoomLevel')}
        min={0.1}
        max={4}
        step={0.1}
        value={zoomLevel}
        onValueChange={onZoomChange}
        format={(level) => `${Math.round(level * 100)}%`}
        className='w-20 sm:w-28'
        // The level is written beside the slider: its own head is for screen readers
        fieldClassName='relative [&>.vui-slider-head]:sr-only'
        title={t('zoomLevel')}
      />
      <span className='w-10 text-center text-sm font-medium text-ink-muted tabular-nums'>
        {Math.round(zoomLevel * 100)}%
      </span>
      <Button
        variant='quiet'
        size='sm'
        icon={<PlusIcon className='block size-4' />}
        onClick={() => onZoomChange(Math.min(4, zoomLevel + 0.1))}
        aria-label={t('zoomIn')}
        title={t('zoomIn')}
      />
      <div className='mx-0.5 h-5 w-px bg-line' aria-hidden='true' />
      <Button
        variant='quiet'
        size='sm'
        icon={<ScanIcon className='block size-4' />}
        onClick={onResetZoom}
        aria-label={t('resetZoomLevel')}
        title={t('resetZoomLevel')}
      />
      {onToggleFullscreen && (
        <>
          <div className='mx-0.5 h-5 w-px bg-line' aria-hidden='true' />
          <Button
            variant='quiet'
            size='sm'
            icon={
              isFullscreen ? (
                <Minimize2Icon className='block size-4' />
              ) : (
                <Maximize2Icon className='block size-4' />
              )
            }
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
            aria-pressed={isFullscreen}
            title={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
          />
        </>
      )}
    </div>
  )
}
