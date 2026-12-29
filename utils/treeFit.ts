/** Branches from this depth down start closed, when the tree is not too wide. */
export const DEFAULT_COLLAPSE_LEVEL = 4

/** Below this the names on the cards (14 px) can no longer be read. */
export const LOWEST_FIT_SCALE = 0.7

/** Tried in turn when the tree would be too small: three generations, then two. */
const FEWER_LEVELS = [2, 1]

/** Whether a tree this wide is readable when it is made to fit. */
export function fitsReadably(available: number, treeWidth: number): boolean {
  return available >= treeWidth * LOWEST_FIT_SCALE
}

/** The scale that shows the full width: never enlarged, never unreadable. */
export function fitScale(available: number, treeWidth: number): number {
  if (!(available > 0) || !(treeWidth > 0)) return 1
  // Rounded down: a hair too large would cut the edge.
  const scale = Math.floor((available / treeWidth) * 100) / 100
  return Math.min(1, Math.max(LOWEST_FIT_SCALE, scale))
}

/** One direction of the view: the frame's size and the scaled tree's, in pixels. */
export interface ViewAxis {
  view: number
  content: number
  /** A tree narrower than the frame sits in its middle (sideways only). */
  centred: boolean
}

const inset = ({ view, content, centred }: ViewAxis) =>
  centred ? Math.max(0, (view - content) / 2) : 0

/** The place on the unscaled tree that is in the middle of the view. */
export function centrePoint(
  scroll: number,
  axis: ViewAxis,
  scale: number
): number {
  if (!(scale > 0)) return 0
  return (scroll + axis.view / 2 - inset(axis)) / scale
}

/**
 * The scroll offset that puts `point` back in the middle of a view of another
 * size, as near as the tree's edges allow.
 */
export function scrollForCentre(
  point: number,
  axis: ViewAxis,
  scale: number
): number {
  const wanted = point * scale + inset(axis) - axis.view / 2
  const furthest = Math.max(0, axis.content - axis.view)
  return Math.min(furthest, Math.max(0, wanted))
}

/**
 * Where a place on the tree is once the tree itself has another size (cards
 * are wider on a wider screen): the same share of the way across.
 */
export function pointOnResizedTree(
  point: number,
  oldSize: number,
  newSize: number
): number {
  if (!(oldSize > 0) || !(newSize > 0)) return point
  return (point * newSize) / oldSize
}

/** The next depth to try with fewer generations open; null when none is left. */
export function fewerGenerations(level: number): number | null {
  return FEWER_LEVELS.find((next) => next < level || level <= 0) ?? null
}
