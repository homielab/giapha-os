// Pictures of an element on the page (the tree, the mind map, the bubble
// map) for utils/exportFile.ts: the whole element at once, or one PDF sheet
// at a time when it is too large for that. html-to-image is loaded on the
// first export, so the views don't ship it.
import { keepInExport } from '@/utils/exportFilter'
import {
  layoutOf,
  PIECE_UNIT_SELECTOR,
  pieceFilter,
  unitsOutside,
  type Box
} from '@/utils/exportPieces'
import {
  canvasLimitsFor,
  ExportCancelledError,
  ExportChangedError,
  ExportTooLargeError,
  planCapture,
  safePixelRatio
} from '@/utils/exportScale'
import type { PdfTile } from '@/utils/pdfTiles'

// jsPDF and canvas need literal colours: the light-theme ("Men ngọc") vui
// token values from @homielab/vui/dist/tokens.css, used on paper whatever the
// screen theme is, and as fallbacks when a variable can't be read.
export const LIGHT_CANVAS = '#e4e9df' // --vui-color-bg-canvas (ngoc-100)
export const LIGHT_RAISED = '#f4f6f0' // --vui-color-bg-raised (ngoc-50)
export const LIGHT_INK_MUTED = '#4b5346' // --vui-color-text-muted (ngoc-700)

export interface Size {
  height: number
  width: number
}

/** One sheet's picture and the size it takes on the sheet, in points. */
export interface TilePicture {
  canvas: HTMLCanvasElement
  height: number
  width: number
}

/** The resolved value of a vui colour token where `element` sits. */
export function tokenColor(element: Element, name: string, fallback: string) {
  return getComputedStyle(element).getPropertyValue(name).trim() || fallback
}

/**
 * Switches the subtree to the light theme (vui tokens live on [data-theme]
 * selectors) and returns the function that puts the old value back. The colours
 * change at once: transitions are off under EXPORTING_ATTRIBUTE (globals.css), or
 * the picture would show names halfway between the two themes.
 */
export function forceLightTheme(element: HTMLElement) {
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

/**
 * Has the photos decoded as they are drawn, and returns the function that puts the old
 * way back. The picture is drawn only once, and Safari and the Mac app leave a photo out
 * of that drawing when it may be decoded later (`decoding="async"`, as next/image sets it).
 */
export function decodePhotosInStep(element: HTMLElement) {
  const photos = Array.from(element.querySelectorAll('img'), (photo) => ({
    photo,
    previous: photo.getAttribute('decoding')
  }))
  photos.forEach(({ photo }) => photo.setAttribute('decoding', 'sync'))
  return () =>
    photos.forEach(({ photo, previous }) => {
      if (previous === null) photo.removeAttribute('decoding')
      else photo.setAttribute('decoding', previous)
    })
}

export function exportSize(element: HTMLElement): Size {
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
export function planFor(element: HTMLElement, size: Size, paged: boolean) {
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

export function stopIfCancelled(signal: AbortSignal) {
  if (signal.aborted) throw new ExportCancelledError()
}

/** Lets the page draw the progress and take a click on Cancel. */
export const breathe = () => new Promise<void>((resolve) => setTimeout(resolve))

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

/** One PNG (a data URL) of the whole element. */
export async function captureWhole(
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
    // Too many elements for the browser to hold as one picture: Chrome
    // cannot build the string (RangeError), Safari refuses to load it (the
    // image's error event).
    if (err instanceof RangeError || err instanceof Event) {
      throw new ExportTooLargeError(canSlice(element))
    }
    throw err
  }
}

/**
 * Captures the element one PDF sheet at a time (`tile` in points, `scale` =
 * points per CSS px), copying only the branches that reach into the sheet.
 * The page stays usable meanwhile, so a sheet of a tree that has changed since
 * the start throws `ExportChangedError`.
 */
export async function pieceCapturer(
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
  const layout = layoutOf(element)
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
    if (layoutOf(element) !== layout) throw new ExportChangedError()
    return { canvas, height: tileHeight * scale, width: tileWidth * scale }
  }
}

/** Cuts the sheets out of one picture of the whole element. */
export function sliceCapturer(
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
