'use client'

import { Button } from '@homielab/vui-react/button'
import {
  Maximize2Icon,
  Minimize2Icon,
  ScanIcon,
  ZoomInIcon,
  ZoomOutIcon
} from '@homielab/vui-react/icons'
import { Join } from '@homielab/vui-react/join'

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
      <Join>
        <Button
          variant='secondary'
          icon={<ZoomOutIcon className='block size-4' />}
          onClick={handleZoomOut}
          aria-label={t('zoomOut')}
          title={t('zoomOut')}
          disabled={scale <= 0.3}
        />
        <Button
          variant='secondary'
          onClick={handleResetZoom}
          className='min-w-16 px-2 tabular-nums'
          title={t('resetZoom')}>
          {Math.round(scale * 100)}%
        </Button>
        <Button
          variant='secondary'
          icon={<ZoomInIcon className='block size-4' />}
          onClick={handleZoomIn}
          aria-label={t('zoomIn')}
          title={t('zoomIn')}
          disabled={scale >= 2}
        />
      </Join>

      <Button
        variant='secondary'
        icon={<ScanIcon className='block size-4' />}
        onClick={handleFit}
        aria-label={t('fitTree')}
        title={t('fitTree')}
      />

      {onToggleFullscreen && (
        <Button
          variant='secondary'
          icon={
            isFullscreen ? (
              <Minimize2Icon className='block size-4' />
            ) : (
              <Maximize2Icon className='block size-4' />
            )
          }
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
          title={isFullscreen ? t('exitFullscreen') : t('fullscreen')}
        />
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
