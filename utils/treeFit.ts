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

/** The next depth to try with fewer generations open; null when none is left. */
export function fewerGenerations(level: number): number | null {
  return FEWER_LEVELS.find((next) => next < level || level <= 0) ?? null
}
