'use client'

import {
  DownloadIcon,
  FileImageIcon,
  FileTextIcon,
  XIcon
} from '@homielab/vui-react/icons'
import { AnimatePresence, m } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

import { usePopupMenu } from '@/hooks/usePopupMenu'
import { useI18n } from '@/lib/i18n/useI18n'
import { noticeAria } from '@/utils/a11y'
import { exportElement, type ExportFormat } from '@/utils/exportFile'
import {
  ExportCancelledError,
  ExportChangedError,
  ExportTooLargeError
} from '@/utils/exportScale'
import { type PdfPageFormat } from '@/utils/pdfTiles'

const PDF_FORMAT_KEY = 'giapha-pdf-format'
/** The paged format offered when one picture of the tree would be too large. */
const PAGED_FALLBACK: PdfPageFormat = 'a3'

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
  /** Sheets done and in all, while a paged PDF is being made. */
  const [progress, setProgress] = useState<{
    done: number
    total: number
  } | null>(null)
  const [error, setError] = useState<{
    message: string
    /** The tree still exports as a paged PDF: offer it. */
    offerPaged: boolean
  } | null>(null)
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
  const runRef = useRef<AbortController | null>(null)

  useEffect(
    () => () => {
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current)
      runRef.current?.abort()
    },
    []
  )

  const handleExport = async (format: ExportFormat) => {
    const run = new AbortController()
    runRef.current = run
    try {
      setIsExporting(true)
      setProgress(null)
      closeMenu()
      setError(null)
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current)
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
        await exportElement(element, format, {
          onProgress: (done, total) => setProgress({ done, total }),
          pageLabel: t('pdfPageLabel'),
          signal: run.signal
        })
      } finally {
        restore?.()
      }
    } catch (err) {
      if (err instanceof ExportCancelledError) return
      console.error('Export error:', err)
      if (err instanceof ExportTooLargeError) {
        // Stays until dismissed: it tells the person what to do instead.
        setError({
          message: t(
            err.pagedPdfWorks ? 'exportTooLargeUsePages' : 'exportTooLarge'
          ),
          offerPaged: err.pagedPdfWorks
        })
        return
      }
      setError({
        message: t(
          err instanceof ExportChangedError
            ? 'exportTreeChanged'
            : 'exportError'
        ),
        offerPaged: false
      })
      errorTimeoutRef.current = setTimeout(() => setError(null), 5000)
    } finally {
      setIsExporting(false)
      setProgress(null)
    }
  }

  return (
    // On a phone the menu and the message hang from the whole toolbar: the
    // button can sit too far left for them to fit beside it.
    <div className='sm:relative' ref={containerRef}>
      <button
        type='button'
        ref={buttonRef}
        {...buttonProps}
        onClick={toggleMenu}
        disabled={isExporting}
        className='vui-btn aria-expanded:bg-primary-soft aria-expanded:text-primary'
        data-variant='secondary'>
        {isExporting ? (
          <span className='vui-spinner' data-size='sm' aria-hidden='true' />
        ) : (
          <DownloadIcon className='size-4 shrink-0' aria-hidden='true' />
        )}
        <span
          className={`min-w-max ${progress ? '' : 'hidden sm:inline'}`}
          aria-live='polite'>
          {!isExporting
            ? t('exportFile')
            : progress
              ? t('exportingPages', progress)
              : t('exporting')}
        </span>
      </button>
      {isExporting && (
        <button
          type='button'
          onClick={() => runRef.current?.abort()}
          className='vui-btn ml-2'
          data-variant='quiet'>
          {t('cancel')}
        </button>
      )}

      <AnimatePresence>
        {showMenu && !isExporting && (
          <m.div
            id={menuId}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className='vui-menu absolute top-full right-4 z-50 mt-2 w-64 sm:right-0'>
            <button
              type='button'
              onClick={() => handleExport('png')}
              className='vui-menu-item'>
              <FileImageIcon className='size-4' aria-hidden='true' />
              {t('saveAsImage')}
            </button>
            {PDF_FORMATS.map((format) => (
              <button
                type='button'
                key={format}
                onClick={() => handleExport(format)}
                className={`vui-menu-item ${pdfFormat === format ? 'text-primary' : ''}`}>
                <FileTextIcon className='size-4 shrink-0' aria-hidden='true' />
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
            className='vui-alert absolute top-full right-4 z-50 mt-2 w-64 shadow-md sm:right-0'
            data-tone='danger'>
            <div className='flex items-start justify-between gap-2'>
              <p className='vui-alert-text text-sm'>{error.message}</p>
              <button
                type='button'
                onClick={() => setError(null)}
                aria-label={t('clearError')}
                title={t('clearError')}
                className='vui-btn -my-1.5 -mr-2 shrink-0'
                data-variant='quiet'
                data-size='sm'
                data-icon>
                <XIcon className='size-4' aria-hidden='true' />
              </button>
            </div>
            {error.offerPaged && (
              <button
                type='button'
                onClick={() => handleExport(PAGED_FALLBACK)}
                className='vui-btn mt-2'
                data-variant='secondary'
                data-size='sm'>
                <FileTextIcon className='size-4 shrink-0' aria-hidden='true' />
                {t('saveAsPdfA3')}
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
