// A very large tree is captured for a paged PDF one page at a time: each
// capture copies only the branches that reach into that page. A branch that
// does not is kept as an empty box of the same size, so everything else stays
// where it is.

/** A rectangle in the exported element's own CSS px, from its top left. */
export interface Box {
  bottom: number
  left: number
  right: number
  top: number
}

/** The tree's branches: an `li` holds a person's row and their descendants. */
export const PIECE_UNIT_SELECTOR = 'li'

/**
 * Kept around each page, in CSS px: what a row draws just outside its branch
 * (the spouse ring badge, a focus ring) still lands on the page.
 */
export const PIECE_MARGIN = 32

/** True when `box` reaches into `area` grown by `margin` on every side. */
export function boxTouches(box: Box, area: Box, margin = 0): boolean {
  return (
    box.right > area.left - margin &&
    box.left < area.right + margin &&
    box.bottom > area.top - margin &&
    box.top < area.bottom + margin
  )
}

/** The units that draw nothing on the page `area`. */
export function unitsOutside<T>(
  boxes: ReadonlyMap<T, Box>,
  area: Box,
  margin = PIECE_MARGIN
): Set<T> {
  const outside = new Set<T>()
  boxes.forEach((box, unit) => {
    if (!boxTouches(box, area, margin)) outside.add(unit)
  })
  return outside
}

/** What gives the tree its layout: the branches and the row of people in each. */
const LAYOUT_SELECTOR = 'li, .tree-row'

/**
 * The layout as text: the same text means every branch and row is still there
 * at the same size. Zooming and scrolling don't change it.
 */
export function layoutOf(element: Pick<HTMLElement, 'querySelectorAll'>) {
  return Array.from(
    element.querySelectorAll<HTMLElement>(LAYOUT_SELECTOR),
    (part) => `${part.offsetWidth}x${part.offsetHeight}`
  ).join()
}

type Filter = (node: Node) => boolean

/**
 * `filter` for html-to-image that empties the units in `outside`: the unit
 * itself is copied (it keeps its size and its place), what is inside it is
 * not. `keep` is asked about every other node.
 */
export function pieceFilter(
  outside: ReadonlySet<Element>,
  keep: Filter,
  unitSelector = PIECE_UNIT_SELECTOR
): Filter {
  return (node) => {
    const unit = node.parentElement?.closest(unitSelector)
    if (unit && outside.has(unit)) return false
    return keep(node)
  }
}
