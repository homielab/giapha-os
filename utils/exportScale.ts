// Browsers refuse to create canvases past a size limit, and html-to-image then
// throws. Safari (macOS and iOS) caps the canvas area at 16,777,216 px; iOS and
// Android also cap each side lower than desktop browsers do.

export interface CanvasLimits {
  /** Longest allowed canvas side in device pixels. */
  maxSide: number
  /** Largest allowed canvas area (width * height) in device pixels. */
  maxArea: number
}

export const DESKTOP_CANVAS_LIMITS: CanvasLimits = {
  maxArea: 16_000_000,
  maxSide: 16384
}

export const MOBILE_CANVAS_LIMITS: CanvasLimits = {
  maxArea: 16_000_000,
  maxSide: 8192
}

/** Sharpest ratio used for small trees (retina quality). */
export const MAX_PIXEL_RATIO = 2
/** Below this nothing can be made out, so the export is refused instead. */
export const MIN_PIXEL_RATIO = 0.1
/** Below this the names in a family tree can no longer be read. */
export const READABLE_PIXEL_RATIO = 0.5

export interface PixelRatioResult {
  ratio: number
  /** True when even the lowest allowed ratio would exceed the canvas limits. */
  tooLarge: boolean
}

/**
 * Pixel ratio for rasterizing a `width` x `height` CSS px element so the
 * canvas stays within `limits`: at most MAX_PIXEL_RATIO, scaled down (below 1
 * when needed, never below `minRatio`) to fit the longest side and the area.
 */
export function safePixelRatio(
  width: number,
  height: number,
  limits: CanvasLimits = DESKTOP_CANVAS_LIMITS,
  minRatio = MIN_PIXEL_RATIO
): PixelRatioResult {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return { ratio: minRatio, tooLarge: true }
  }
  const bySide = limits.maxSide / Math.max(width, height)
  const byArea = Math.sqrt(limits.maxArea / (width * height))
  const ratio = Math.min(MAX_PIXEL_RATIO, bySide, byArea)
  if (ratio < minRatio) {
    return { ratio: minRatio, tooLarge: true }
  }
  return { ratio, tooLarge: false }
}

export type CapturePlan =
  /** One picture of the whole element at `ratio`. */
  | { mode: 'whole'; ratio: number }
  /** One picture per PDF page, so no canvas has to hold the whole element. */
  | { mode: 'pieces' }
  /** No picture: it would come out cut, blank or unreadable. */
  | { mode: 'tooLarge' }

/**
 * How to capture a `width` x `height` CSS px element.
 *
 * `sliceable` = it can be captured page by page (the family tree). Then a
 * paged PDF is captured in pieces, and a single picture (PNG, one-page PDF)
 * refused, once the names in one picture of everything would be unreadable.
 * Other elements keep one picture down to MIN_PIXEL_RATIO.
 */
export function planCapture(
  width: number,
  height: number,
  limits: CanvasLimits,
  { paged, sliceable }: { paged: boolean; sliceable: boolean }
): CapturePlan {
  if (sliceable && paged) {
    const { ratio, tooLarge } = safePixelRatio(width, height, limits)
    return tooLarge || ratio < READABLE_PIXEL_RATIO
      ? { mode: 'pieces' }
      : { mode: 'whole', ratio }
  }
  const { ratio, tooLarge } = safePixelRatio(
    width,
    height,
    limits,
    sliceable ? READABLE_PIXEL_RATIO : MIN_PIXEL_RATIO
  )
  return tooLarge ? { mode: 'tooLarge' } : { mode: 'whole', ratio }
}

/**
 * Canvas limits for the current device: phones and tablets (iOS, iPadOS that
 * reports itself as a Mac, Android) get the lower mobile side limit.
 */
export function canvasLimitsFor(
  userAgent: string,
  maxTouchPoints = 0
): CanvasLimits {
  const mobileUa = /iPhone|iPad|iPod|Android|Mobile/i.test(userAgent)
  const iPadAsMac = /Macintosh/i.test(userAgent) && maxTouchPoints > 1
  return mobileUa || iPadAsMac ? MOBILE_CANVAS_LIMITS : DESKTOP_CANVAS_LIMITS
}

/** Thrown when the tree cannot be exported as one readable picture. */
export class ExportTooLargeError extends Error {
  /** True when the same tree can still be exported as a paged PDF. */
  readonly pagedPdfWorks: boolean

  constructor(pagedPdfWorks = false) {
    super('Export too large for a canvas')
    this.name = 'ExportTooLargeError'
    this.pagedPdfWorks = pagedPdfWorks
  }
}

/**
 * Thrown when the tree changed while its sheets were being captured (a branch
 * folded, a filter switched): the sheets would no longer fit together.
 */
export class ExportChangedError extends Error {
  constructor() {
    super('The tree changed during the export')
    this.name = 'ExportChangedError'
  }
}

/** Thrown when the person cancelled the export; nothing is saved. */
export class ExportCancelledError extends Error {
  constructor() {
    super('Export cancelled')
    this.name = 'ExportCancelledError'
  }
}
