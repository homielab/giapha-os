// Saves an element on the page (the tree, the mind map, the bubble map) as a
// PNG or PDF file. jsPDF is loaded on the first export, so the views don't
// ship it.
import { formatIsoDay } from '@/utils/dateHelpers'
import {
  breathe,
  captureWhole,
  decodePhotosInStep,
  exportSize,
  forceLightTheme,
  LIGHT_CANVAS,
  LIGHT_INK_MUTED,
  LIGHT_RAISED,
  loadImage,
  pieceCapturer,
  planFor,
  sliceCapturer,
  stopIfCancelled,
  tokenColor,
  type TilePicture
} from '@/utils/exportCapture'
import { EXPORTING_ATTRIBUTE } from '@/utils/exportFilter'
import { ExportTooLargeError } from '@/utils/exportScale'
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

// jsPDF works in points (1/72 inch). CSS px are 1/96 inch, so convert with
// 72/96. Using unit 'px' without the px_scaling hotfix inverts the scale and
// produces wrong-sized pages, so use 'pt' explicitly.
const PX_TO_PT = 72 / 96
const MAX_PDF_DIMENSION_PT = 14400 // jsPDF hard limit per page side

type PdfPage = ReturnType<typeof choosePdfLayout>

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

    const inPieces = async (format: Exclude<PdfPageFormat, 'single'>) => {
      // Portrait or landscape, whichever takes fewer sheets; the scale keeps
      // the tree legible on paper.
      const page = choosePdfLayout(size.width, size.height, format)
      return pagedPdf(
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
    if (plan.mode === 'pieces' && format !== 'single') {
      return await inPieces(format)
    }
    if (plan.mode !== 'whole') throw new ExportTooLargeError()

    let imgData: string
    try {
      imgData = await captureWhole(element, size, plan.ratio, paper)
    } catch (err) {
      // Small enough on paper, but too many elements for one picture.
      const sliceable = err instanceof ExportTooLargeError && err.pagedPdfWorks
      if (!sliceable || format === 'single') throw err
      return await inPieces(format)
    }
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
 * of saving a picture that would be cut, blank or unreadable,
 * `ExportChangedError` when the tree changed between two sheets, and
 * `ExportCancelledError` when the person cancelled.
 */
export async function exportElement(
  element: HTMLElement,
  format: ExportFormat,
  run: ExportRun
) {
  // Tells the element's CSS to draw what it skips while off screen.
  element.setAttribute(EXPORTING_ATTRIBUTE, '')
  const restorePhotos = decodePhotosInStep(element)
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
    restorePhotos()
  }
}
