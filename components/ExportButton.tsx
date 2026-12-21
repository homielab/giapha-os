'use client'

import { AnimatePresence, m } from 'framer-motion'
import { Download, FileImage, FileText, Loader2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { usePopupMenu } from '@/hooks/usePopupMenu'
import { useI18n } from '@/lib/i18n/useI18n'
import { noticeAria } from '@/utils/a11y'
import { formatIsoDay } from '@/utils/dateHelpers'
import { keepInExport } from '@/utils/exportFilter'
import {
  canvasLimitsFor,
  ExportTooLargeError,
  safePixelRatio
} from '@/utils/exportScale'
import {
  choosePdfLayout,
  PDF_OVERLAP_PT,
  planPdfTiles,
  type PdfPageFormat
} from '@/utils/pdfTiles'

const PDF_FORMAT_KEY = 'giapha-pdf-format'

// jsPDF and canvas need literal colours: the light-theme ("Men ngọc") vui
// token values from @homielab/vui/dist/tokens.css, used on paper whatever the
// screen theme is, and as fallbacks when a variable can't be read.
const LIGHT_CANVAS = '#e4e9df' // --vui-color-bg-canvas (ngoc-100)
const LIGHT_RAISED = '#f4f6f0' // --vui-color-bg-raised (ngoc-50)
const LIGHT_INK_MUTED = '#4b5346' // --vui-color-text-muted (ngoc-700)

/** The resolved value of a vui colour token where `element` sits. */
function tokenColor(element: Element, name: string, fallback: string) {
  return getComputedStyle(element).getPropertyValue(name).trim() || fallback
}

/**
 * Switches the subtree to the light theme (vui tokens live on [data-theme]
 * selectors) and returns the function that puts the old value back.
 */
function forceLightTheme(element: HTMLElement) {
  const previous = element.getAttribute('data-theme')
  const previousColor = element.style.color
  element.setAttribute('data-theme', 'light')
  // The inherited text colour was resolved in the screen theme: resolve it
  // again here, so text without its own colour class turns dark too.
  element.style.color = 'var(--vui-color-text-default)'
  return () => {
    if (previous === null) element.removeAttribute('data-theme')
    else element.setAttribute('data-theme', previous)
    element.style.color = previousColor
  }
}
const PDF_FORMATS: PdfPageFormat[] = ['single', 'a4', 'a3']

// The menu is closed while hydrating, so reading storage here cannot mismatch.
function readSavedPdfFormat(): PdfPageFormat {
  if (typeof window === 'undefined') return 'single'
  try {
    const saved = localStorage.getItem(PDF_FORMAT_KEY)
    if (PDF_FORMATS.includes(saved as PdfPageFormat)) {
      return saved as PdfPageFormat
    }
  } catch {
    // Storage can be blocked; the default format still works.
  }
  return 'single'
}

interface ExportButtonProps {
  /** Element to capture; the tree and mind map use `export-container`. */
  targetId?: string
  /**
   * Lays the target out for the capture (e.g. the whole bubble map instead of
   * the zoomed viewport) and returns the function that undoes it.
   */
  prepare?: (element: HTMLElement) => (() => void) | null
}

export default function ExportButton({
  targetId = 'export-container',
  prepare
}: ExportButtonProps = {}) {
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pdfFormat, setPdfFormat] = useState<PdfPageFormat>(readSavedPdfFormat)
  const { t } = useI18n()
  const {
    isOpen: showMenu,
    close: closeMenu,
    toggle: toggleMenu,
    containerRef,
    buttonRef,
    menuId,
    buttonProps
  } = usePopupMenu()
  const errorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current)
    },
    []
  )

  const getExportSize = (element: HTMLElement) => {
    const width = Math.ceil(
      Math.max(element.scrollWidth, element.offsetWidth, element.clientWidth)
    )
    const height = Math.ceil(
      Math.max(element.scrollHeight, element.offsetHeight, element.clientHeight)
    )
    return { height, width }
  }

  // Browsers cap canvas size (Safari ~16.7M px area, mobile sides ~8192px),
  // so large trees are rasterized below 1x instead of failing in html-to-image.
  const getPixelRatio = (width: number, height: number) => {
    const { ratio, tooLarge } = safePixelRatio(
      width,
      height,
      canvasLimitsFor(navigator.userAgent, navigator.maxTouchPoints)
    )
    if (tooLarge) throw new ExportTooLargeError()
    return ratio
  }

  const downloadDataUrl = (url: string, filename: string) => {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })

  const handleExportPng = async (element: HTMLElement) => {
    const { height, width } = getExportSize(element)
    const pixelRatio = getPixelRatio(width, height)
    // Loaded on click so the tree views don't ship the export libraries.
    const { toPng } = await import('html-to-image')
    // The image keeps the theme on screen, on its own canvas colour.
    const url = await toPng(element, {
      backgroundColor: tokenColor(
        document.documentElement,
        '--vui-color-bg-canvas',
        LIGHT_CANVAS
      ),
      cacheBust: true,
      filter: keepInExport,
      height,
      pixelRatio,
      style: {
        height: `${height}px`,
        transform: 'none',
        transformOrigin: 'top left',
        width: `${width}px`
      },
      width
    })
    downloadDataUrl(url, `giapha-sodo-${formatIsoDay()}.png`)
  }

  const handleExportPdf = async (
    element: HTMLElement,
    format: PdfPageFormat
  ) => {
    const { height: cssHeight, width: cssWidth } = getExportSize(element)
    const pixelRatio = getPixelRatio(cssWidth, cssHeight)
    const [{ toPng }, { jsPDF }] = await Promise.all([
      import('html-to-image'),
      import('jspdf')
    ])

    // Paper is light: capture the tree in the light theme even when the
    // screen is dark, so the page prints and reads well.
    const restoreTheme = forceLightTheme(element)
    let imgData: string
    let paper: string
    try {
      paper = tokenColor(element, '--vui-color-bg-canvas', LIGHT_CANVAS)
      imgData = await toPng(element, {
        backgroundColor: paper,
        cacheBust: true,
        filter: keepInExport,
        height: cssHeight,
        pixelRatio,
        style: {
          height: `${cssHeight}px`,
          transform: 'none',
          transformOrigin: 'top left',
          width: `${cssWidth}px`
        },
        width: cssWidth
      })
    } finally {
      restoreTheme()
    }

    // Measure the rasterized image (CSS px * pixelRatio) so the PDF page
    // matches the actual bitmap aspect ratio instead of assuming scroll size.
    const img = await loadImage(imgData)
    const imgWidth = img.naturalWidth || Math.round(cssWidth * pixelRatio)
    const imgHeight = img.naturalHeight || Math.round(cssHeight * pixelRatio)

    // jsPDF works in points (1/72 inch). CSS px are 1/96 inch, so convert
    // with 72/96. Using unit 'px' without the px_scaling hotfix inverts the
    // scale and produces wrong-sized pages, so use 'pt' explicitly.
    const PX_TO_PT = 72 / 96
    const MAX_PDF_DIMENSION_PT = 14400 // jsPDF hard limit per page side
    let pdfWidth = imgWidth * PX_TO_PT
    let pdfHeight = imgHeight * PX_TO_PT
    const longestSide = Math.max(pdfWidth, pdfHeight)
    if (longestSide > MAX_PDF_DIMENSION_PT) {
      const scale = MAX_PDF_DIMENSION_PT / longestSide
      pdfWidth *= scale
      pdfHeight *= scale
    }

    const filename = `giapha-sodo-${formatIsoDay()}.pdf`

    if (format !== 'single') {
      // Portrait or landscape, whichever takes fewer sheets; the scale keeps
      // the tree legible on paper.
      const page = choosePdfLayout(cssWidth, cssHeight, format)
      // Points per bitmap pixel.
      const ptPerPx = page.scale / pixelRatio
      const plan = planPdfTiles(
        imgWidth * ptPerPx,
        imgHeight * ptPerPx,
        page.width,
        page.height,
        PDF_OVERLAP_PT
      )
      const tiled = new jsPDF({
        compress: true,
        format: [page.width, page.height],
        orientation: page.orientation,
        unit: 'pt'
      })
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('canvas')
      const total = plan.tiles.length
      plan.tiles.forEach((tile, index) => {
        if (index > 0) {
          tiled.addPage([page.width, page.height], page.orientation)
        }
        const sx = Math.round(tile.x / ptPerPx)
        const sy = Math.round(tile.y / ptPerPx)
        const sw = Math.min(Math.round(tile.w / ptPerPx), imgWidth - sx)
        const sh = Math.min(Math.round(tile.h / ptPerPx), imgHeight - sy)
        canvas.width = sw
        canvas.height = sh
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, sw, sh)
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)
        tiled.addImage(
          canvas.toDataURL('image/png'),
          'PNG',
          0,
          0,
          sw * ptPerPx,
          sh * ptPerPx,
          undefined,
          'FAST'
        )
        const label = `${t('pdfPageLabel')} ${tile.row + 1},${tile.col + 1} / ${plan.rows}x${plan.cols} (${index + 1}/${total})`
        tiled.setFontSize(8)
        const textWidth = tiled.getTextWidth(label)
        tiled.setFillColor(LIGHT_RAISED)
        tiled.rect(
          page.width - textWidth - 12,
          page.height - 16,
          textWidth + 8,
          12,
          'F'
        )
        tiled.setTextColor(LIGHT_INK_MUTED)
        tiled.text(label, page.width - 8, page.height - 7, { align: 'right' })
      })
      tiled.save(filename)
      return
    }

    const pdf = new jsPDF({
      compress: true,
      format: [pdfWidth, pdfHeight],
      orientation: pdfWidth > pdfHeight ? 'landscape' : 'portrait',
      unit: 'pt'
    })
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST')
    pdf.save(filename)
  }

  const handleExport = async (format: 'png' | PdfPageFormat) => {
    try {
      setIsExporting(true)
      closeMenu()
      setError(null)
      if (format !== 'png') {
        setPdfFormat(format)
        try {
          localStorage.setItem(PDF_FORMAT_KEY, format)
        } catch {
          // Remembering the choice is optional.
        }
      }

      // Add a small delay to allow UI to update (close menu) before capturing
      await new Promise((resolve) => setTimeout(resolve, 100))

      const element = document.getElementById(targetId)
      if (!element) throw new Error(t('exportError'))

      const restore = prepare?.(element) ?? null
      try {
        if (format === 'png') {
          await handleExportPng(element)
        } else {
          await handleExportPdf(element, format)
        }
      } finally {
        restore?.()
      }
    } catch (err) {
      console.error('Export error:', err)
      setError(
        t(err instanceof ExportTooLargeError ? 'exportTooLarge' : 'exportError')
      )
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current)
      errorTimeoutRef.current = setTimeout(() => setError(null), 5000)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className='relative' ref={containerRef}>
      <button
        type='button'
        ref={buttonRef}
        {...buttonProps}
        onClick={toggleMenu}
        disabled={isExporting}
        className='vui-btn aria-expanded:bg-primary-soft aria-expanded:text-primary'
        data-variant='secondary'>
        {isExporting ? (
          <Loader2
            className='size-4 shrink-0 animate-spin'
            aria-hidden='true'
          />
        ) : (
          <Download className='size-4 shrink-0' aria-hidden='true' />
        )}
        <span className='hidden min-w-max sm:inline'>
          {isExporting ? t('exporting') : t('exportFile')}
        </span>
      </button>

      <AnimatePresence>
        {showMenu && !isExporting && (
          <m.div
            id={menuId}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className='absolute top-full right-0 z-50 mt-2 w-64 overflow-hidden rounded-lg bg-raised py-2 shadow-md sm:right-auto sm:left-0'>
            <button
              type='button'
              onClick={() => handleExport('png')}
              className='flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-primary-soft hover:text-primary'>
              <FileImage className='size-4' aria-hidden='true' />
              {t('saveAsImage')}
            </button>
            {PDF_FORMATS.map((format) => (
              <button
                type='button'
                key={format}
                onClick={() => handleExport(format)}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium transition-colors hover:bg-primary-soft hover:text-primary ${
                  pdfFormat === format ? 'text-primary' : 'text-ink'
                }`}>
                <FileText className='size-4 shrink-0' aria-hidden='true' />
                {format === 'single'
                  ? t('saveAsPdf')
                  : format === 'a4'
                    ? t('saveAsPdfA4')
                    : t('saveAsPdfA3')}
              </button>
            ))}
          </m.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {error && (
          <m.div
            {...noticeAria('error')}
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className='vui-alert absolute top-full right-0 z-50 mt-2 w-64 shadow-md'
            data-tone='danger'>
            <div className='flex items-start justify-between gap-2'>
              <p className='vui-alert-text text-sm'>{error}</p>
              <button
                type='button'
                onClick={() => setError(null)}
                aria-label={t('clearError')}
                title={t('clearError')}
                className='vui-btn -my-1.5 -mr-2 shrink-0'
                data-variant='quiet'
                data-size='sm'
                data-icon>
                <X className='size-4' aria-hidden='true' />
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
