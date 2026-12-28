// Turns an element on the page (the tree, the mind map, the bubble map) into
// a PNG or PDF file. html-to-image and jsPDF are loaded on the first export,
// so the views don't ship them.
import { formatIsoDay } from '@/utils/dateHelpers'
import { EXPORTING_ATTRIBUTE, keepInExport } from '@/utils/exportFilter'
import {
  PIECE_UNIT_SELECTOR,
  pieceFilter,
  unitsOutside,
  type Box
} from '@/utils/exportPieces'
import {
  canvasLimitsFor,
  ExportCancelledError,
  ExportTooLargeError,
  planCapture,
  safePixelRatio
} from '@/utils/exportScale'
import {
  choosePdfLayout,
  PDF_OVERLAP_PT,
  planPdfTiles,
  type PdfPageFormat,
  type PdfTile,
  type PdfTilePlan
} from '@/utils/pdfTiles'
import { saveFile } from '@/utils/saveFile'

export type ExportFormat = 'png' | PdfPageFormat

export interface ExportRun {
  /** Called after each page of a paged PDF. */
  onProgress: (done: number, total: number) => void
  /** The word "Page" on each sheet of a paged PDF. */
  pageLabel: string
  /** Aborted when the person cancels: nothing is saved. */
  signal: AbortSignal
}

// jsPDF and canvas need literal colours: the light-theme ("Men ngọc") vui
// token values from @homielab/vui/dist/tokens.css, used on paper whatever the
// screen theme is, and as fallbacks when a variable can't be read.
const LIGHT_CANVAS = '#e4e9df' // --vui-color-bg-canvas (ngoc-100)
const LIGHT_RAISED = '#f4f6f0' // --vui-color-bg-raised (ngoc-50)
const LIGHT_INK_MUTED = '#4b5346' // --vui-color-text-muted (ngoc-700)

// jsPDF works in points (1/72 inch). CSS px are 1/96 inch, so convert with
// 72/96. Using unit 'px' without the px_scaling hotfix inverts the scale and
// produces wrong-sized pages, so use 'pt' explicitly.
const PX_TO_PT = 72 / 96
const MAX_PDF_DIMENSION_PT = 14400 // jsPDF hard limit per page side

interface Size {
  height: number
  width: number
}

type PdfPage = ReturnType<typeof choosePdfLayout>

/** One sheet's picture and the size it takes on the sheet, in points. */
interface TilePicture {
  canvas: HTMLCanvasElement
  height: number
  width: number
}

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

function exportSize(element: HTMLElement): Size {
  return {
    height: Math.ceil(
      Math.max(element.scrollHeight, element.offsetHeight, element.clientHeight)
    ),
    width: Math.ceil(
      Math.max(element.scrollWidth, element.offsetWidth, element.clientWidth)
    )
  }
}

const canSlice = (element: HTMLElement) =>
  element.querySelector(PIECE_UNIT_SELECTOR) !== null

/**
 * Browsers cap canvas size (Safari ~16.7M px area, mobile sides ~8192px) and
 * hand back a blank or cut picture past it, so the size is checked first.
 */
function planFor(element: HTMLElement, size: Size, paged: boolean) {
  const sliceable = canSlice(element)
  const plan = planCapture(
    size.width,
    size.height,
    canvasLimitsFor(navigator.userAgent, navigator.maxTouchPoints),
    { paged, sliceable }
  )
  if (plan.mode === 'tooLarge') throw new ExportTooLargeError(sliceable)
  return plan
}

function stopIfCancelled(signal: AbortSignal) {
  if (signal.aborted) throw new ExportCancelledError()
}

/** Lets the page draw the progress and take a click on Cancel. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve))

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

/** One PNG (a data URL) of the whole element. */
async function captureWhole(
  element: HTMLElement,
  { height, width }: Size,
  pixelRatio: number,
  backgroundColor: string
) {
  const { toPng } = await import('html-to-image')
  try {
    return await toPng(element, {
      backgroundColor,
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
  } catch (err) {
    // Too many elements for the browser to hold as one picture.
    if (err instanceof RangeError) {
      throw new ExportTooLargeError(canSlice(element))
    }
    throw err
  }
}

/**
 * Captures the element one PDF sheet at a time (`tile` in points, `scale` =
 * points per CSS px), copying only the branches that reach into the sheet.
 */
async function pieceCapturer(
  element: HTMLElement,
  { height, width }: Size,
  scale: number,
  backgroundColor: string
) {
  const { getFontEmbedCSS, toCanvas } = await import('html-to-image')
  // Where each branch is, in the element's own px (it may be zoomed on screen).
  const origin = element.getBoundingClientRect()
  const zoom = origin.width / element.offsetWidth || 1
  const boxes = new Map<Element, Box>()
  element.querySelectorAll(PIECE_UNIT_SELECTOR).forEach((unit) => {
    const rect = unit.getBoundingClientRect()
    boxes.set(unit, {
      bottom: (rect.bottom - origin.top) / zoom,
      left: (rect.left - origin.left) / zoom,
      right: (rect.right - origin.left) / zoom,
      top: (rect.top - origin.top) / zoom
    })
  })
  const fontEmbedCSS = await getFontEmbedCSS(element)
  const limits = canvasLimitsFor(navigator.userAgent, navigator.maxTouchPoints)

  return async (tile: PdfTile): Promise<TilePicture> => {
    const left = tile.x / scale
    const top = tile.y / scale
    const tileWidth = Math.min(tile.w / scale, width - left)
    const tileHeight = Math.min(tile.h / scale, height - top)
    const area = {
      bottom: top + tileHeight,
      left,
      right: left + tileWidth,
      top
    }
    const canvas = await toCanvas(element, {
      backgroundColor,
      cacheBust: true,
      filter: pieceFilter(unitsOutside(boxes, area), keepInExport),
      fontEmbedCSS,
      height: tileHeight,
      pixelRatio: safePixelRatio(tileWidth, tileHeight, limits).ratio,
      style: {
        height: `${height}px`,
        transform: `translate(${-left}px, ${-top}px)`,
        transformOrigin: 'top left',
        width: `${width}px`
      },
      width: tileWidth
    })
    return { canvas, height: tileHeight * scale, width: tileWidth * scale }
  }
}

/** Cuts the sheets out of one picture of the whole element. */
function sliceCapturer(
  img: HTMLImageElement,
  ptPerPx: number,
  backgroundColor: string
) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  return (tile: PdfTile): TilePicture => {
    const sx = Math.round(tile.x / ptPerPx)
    const sy = Math.round(tile.y / ptPerPx)
    const sw = Math.min(Math.round(tile.w / ptPerPx), img.naturalWidth - sx)
    const sh = Math.min(Math.round(tile.h / ptPerPx), img.naturalHeight - sy)
    canvas.width = sw
    canvas.height = sh
    ctx.fillStyle = backgroundColor
    ctx.fillRect(0, 0, sw, sh)
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)
    return { canvas, height: sh * ptPerPx, width: sw * ptPerPx }
  }
}

/** A PDF with one sheet per tile, each labelled with its row and column. */
async function pagedPdf(
  page: PdfPage,
  plan: PdfTilePlan,
  capture: (tile: PdfTile) => Promise<TilePicture> | TilePicture,
  run: ExportRun
) {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({
    compress: true,
    format: [page.width, page.height],
    orientation: page.orientation,
    unit: 'pt'
  })
  const total = plan.tiles.length
  run.onProgress(0, total)
  for (const [index, tile] of plan.tiles.entries()) {
    await breathe()
    stopIfCancelled(run.signal)
    if (index > 0) pdf.addPage([page.width, page.height], page.orientation)
    const picture = await capture(tile)
    pdf.addImage(
      picture.canvas.toDataURL('image/png'),
      'PNG',
      0,
      0,
      picture.width,
      picture.height,
      undefined,
      'FAST'
    )
    const label = `${run.pageLabel} ${tile.row + 1},${tile.col + 1} / ${plan.rows}x${plan.cols} (${index + 1}/${total})`
    pdf.setFontSize(8)
    const textWidth = pdf.getTextWidth(label)
    pdf.setFillColor(LIGHT_RAISED)
    pdf.rect(
      page.width - textWidth - 12,
      page.height - 16,
      textWidth + 8,
      12,
      'F'
    )
    pdf.setTextColor(LIGHT_INK_MUTED)
    pdf.text(label, page.width - 8, page.height - 7, { align: 'right' })
    run.onProgress(index + 1, total)
  }
  return pdf.output('blob')
}

async function pngBlob(element: HTMLElement) {
  const size = exportSize(element)
  const plan = planFor(element, size, false)
  if (plan.mode !== 'whole') throw new ExportTooLargeError()
  // The image keeps the theme on screen, on its own canvas colour.
  const url = await captureWhole(
    element,
    size,
    plan.ratio,
    tokenColor(document.documentElement, '--vui-color-bg-canvas', LIGHT_CANVAS)
  )
  return (await fetch(url)).blob()
}

async function pdfBlob(
  element: HTMLElement,
  format: PdfPageFormat,
  run: ExportRun
) {
  const size = exportSize(element)
  const plan = planFor(element, size, format !== 'single')
  // Paper is light: capture the tree in the light theme even when the
  // screen is dark, so the page prints and reads well.
  const restoreTheme = forceLightTheme(element)
  try {
    const paper = tokenColor(element, '--vui-color-bg-canvas', LIGHT_CANVAS)

    if (plan.mode === 'pieces' && format !== 'single') {
      // Portrait or landscape, whichever takes fewer sheets; the scale keeps
      // the tree legible on paper.
      const page = choosePdfLayout(size.width, size.height, format)
      return await pagedPdf(
        page,
        planPdfTiles(
          size.width * page.scale,
          size.height * page.scale,
          page.width,
          page.height,
          PDF_OVERLAP_PT
        ),
        await pieceCapturer(element, size, page.scale, paper),
        run
      )
    }
    if (plan.mode !== 'whole') throw new ExportTooLargeError()

    const imgData = await captureWhole(element, size, plan.ratio, paper)
    restoreTheme()
    // Measure the rasterized image (CSS px * pixelRatio) so the PDF page
    // matches the actual bitmap aspect ratio instead of assuming scroll size.
    const img = await loadImage(imgData)
    const imgWidth = img.naturalWidth || Math.round(size.width * plan.ratio)
    const imgHeight = img.naturalHeight || Math.round(size.height * plan.ratio)

    if (format !== 'single') {
      const page = choosePdfLayout(size.width, size.height, format)
      // Points per bitmap pixel.
      const ptPerPx = page.scale / plan.ratio
      return await pagedPdf(
        page,
        planPdfTiles(
          imgWidth * ptPerPx,
          imgHeight * ptPerPx,
          page.width,
          page.height,
          PDF_OVERLAP_PT
        ),
        sliceCapturer(img, ptPerPx, paper),
        run
      )
    }

    let pdfWidth = imgWidth * PX_TO_PT
    let pdfHeight = imgHeight * PX_TO_PT
    const longestSide = Math.max(pdfWidth, pdfHeight)
    if (longestSide > MAX_PDF_DIMENSION_PT) {
      const scale = MAX_PDF_DIMENSION_PT / longestSide
      pdfWidth *= scale
      pdfHeight *= scale
    }
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({
      compress: true,
      format: [pdfWidth, pdfHeight],
      orientation: pdfWidth > pdfHeight ? 'landscape' : 'portrait',
      unit: 'pt'
    })
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST')
    return pdf.output('blob')
  } finally {
    restoreTheme()
  }
}

/**
 * Saves `element` as a PNG or PDF file. Throws `ExportTooLargeError` instead
 * of saving a picture that would be cut, blank or unreadable, and
 * `ExportCancelledError` when the person cancelled.
 */
export async function exportElement(
  element: HTMLElement,
  format: ExportFormat,
  run: ExportRun
) {
  // Tells the element's CSS to draw what it skips while off screen.
  element.setAttribute(EXPORTING_ATTRIBUTE, '')
  try {
    const blob =
      format === 'png'
        ? await pngBlob(element)
        : await pdfBlob(element, format, run)
    stopIfCancelled(run.signal)
    await saveFile(
      blob,
      `giapha-sodo-${formatIsoDay()}.${format === 'png' ? 'png' : 'pdf'}`
    )
  } finally {
    element.removeAttribute(EXPORTING_ATTRIBUTE)
  }
}
