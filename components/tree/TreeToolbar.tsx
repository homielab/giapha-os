'use client'

import {
  Maximize2Icon,
  Minimize2Icon,
  ScanIcon,
  ZoomInIcon,
  ZoomOutIcon
} from '@homielab/vui-react/icons'

import { useI18n } from '@/lib/i18n/useI18n'

import BaseToolbar, { type BaseToolbarProps } from './BaseToolbar'

interface TreeToolbarProps extends BaseToolbarProps {
  scale: number
  handleZoomIn: () => void
  handleZoomOut: () => void
  handleResetZoom: () => void
  handleFit: () => void
  isFullscreen: boolean
  /** Left out where the browser has no full screen: no button then. */
  onToggleFullscreen?: () => void
}

type TreeToolbarControlsProps = Pick<
  TreeToolbarProps,
  | 'scale'
  | 'handleZoomIn'
  | 'handleZoomOut'
  | 'handleResetZoom'
  | 'handleFit'
  | 'isFullscreen'
  | 'onToggleFullscreen'
>

export function TreeToolbarControls({
  scale,
  handleZoomIn,
  handleZoomOut,
  handleResetZoom,
  handleFit,
  isFullscreen,
  onToggleFullscreen
}: TreeToolbarControlsProps) {
  const { t } = useI18n()

  return (
    <>
      {/* Zoom Controls */}
      <div className='vui-join'>
        <button
          type='button'
          onClick={handleZoomOut}
          className='vui-btn'
          data-variant='secondary'
          data-icon
          aria-label={t('zoomOut')}
          title={t('zoomOut')}
          disabled={scale <= 0.3}>
          <ZoomOutIcon className='size-4' aria-hidden='true' />
        </button>
        <button
          type='button'
          onClick={handleResetZoom}
          className='vui-btn min-w-16 px-2 tabular-nums'
          data-variant='secondary'
          title={t('resetZoom')}>
          {Math.round(scale * 100)}%
        </button>
        <button
          type='button'
          onClick={handleZoomIn}
          className='vui-btn'
          data-variant='secondary'
          data-icon
          aria-label={t('zoomIn')}
          title={t('zoomIn')}
          disabled={scale >= 2}>
          <ZoomInIcon className='size-4' aria-hidden='true' />
        </button>
      </div>

      <button
        type='button'
        onClick={handleFit}
        className='vui-btn'
        data-variant='secondary'
        data-icon
        aria-label={t('fitTree')}
        title={t('fitTree')}>
        <ScanIcon className='size-4' aria-hidden='true' />
      </button>

      {onToggleFullscreen && (
        <button
          type='button'
          onClick={onToggleFullscreen}
          className='vui-btn'
          data-variant='secondary'
          data-icon
          aria-label={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
          title={isFullscreen ? t('exitFullscreen') : t('fullscreen')}>
          {isFullscreen ? (
            <Minimize2Icon className='size-4' aria-hidden='true' />
          ) : (
            <Maximize2Icon className='size-4' aria-hidden='true' />
          )}
        </button>
      )}
    </>
  )
}

export default function TreeToolbar({
  scale,
  handleZoomIn,
  handleZoomOut,
  handleResetZoom,
  handleFit,
  isFullscreen,
  onToggleFullscreen,
  ...baseProps
}: TreeToolbarProps) {
  return (
    <BaseToolbar {...baseProps} inPlace={isFullscreen}>
      <TreeToolbarControls
        scale={scale}
        handleZoomIn={handleZoomIn}
        handleZoomOut={handleZoomOut}
        handleResetZoom={handleResetZoom}
        handleFit={handleFit}
        isFullscreen={isFullscreen}
        onToggleFullscreen={onToggleFullscreen}
      />
    </BaseToolbar>
  )
}
