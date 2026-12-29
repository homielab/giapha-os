import { useEffect, useLayoutEffect, useReducer, useRef } from 'react'

import {
  centrePoint,
  DEFAULT_COLLAPSE_LEVEL,
  fewerGenerations,
  fitScale,
  fitsReadably,
  pointOnResizedTree,
  scrollForCentre
} from '@/utils/treeFit'

/** Width changes up to this are a scrollbar coming or going, not a new screen. */
const SCROLLBAR = 24

interface TreeFitOptions {
  containerRef: React.RefObject<HTMLDivElement | null>
  treeRef: React.RefObject<HTMLDivElement | null>
  /** The measured tree size the scaled box is drawn with. */
  naturalSize: { width: number; height: number } | null
  scale: number
  setScale: (scale: number) => void
  /** Changes when another person becomes the root: the tree opens anew. */
  rootKey: string
  level: number
  setLevel: (level: number) => void
  /** False once the user chose the generations or opened/closed a branch. */
  canChangeLevel: () => boolean
}

/** What the reader is looking at, kept through a change of the view's size. */
interface Seen {
  /** The place on the unscaled tree in the middle of the view. */
  x: number
  y: number
  /** The unscaled tree's size it was read on: wider cards make a wider tree. */
  treeWidth: number
  treeHeight: number
  /** The view's size it was read at. */
  width: number
  height: number
  /** Panned or zoomed since the tree was fitted. */
  moved: boolean
  /** Where the view was put for the new size; the place is not read back from it. */
  put: {
    left: number
    top: number
    scale: number
    /** The scaled box still had its old size and stopped the scroll short. */
    short: boolean
  } | null
}

const near = (a: number, b: number) => Math.abs(a - b) <= 1

/** Scrolls sideways so the root's row is in the middle. */
export function centreOnRoot(container: HTMLElement) {
  const row = container.querySelector('.tree-row')
  if (!row) return
  const root = row.getBoundingClientRect()
  const frame = container.getBoundingClientRect()
  container.scrollLeft +=
    root.left + root.width / 2 - (frame.left + container.clientWidth / 2)
}

/**
 * Opens the tree at the scale that shows its full width. When that would be
 * too small to read, fewer generations start open; when even those are too
 * wide, the view starts on the root. Runs before anything is painted, again
 * for a new root and for a new screen width (full screen, a turned phone)
 * while the user has neither moved nor zoomed; once they have, the place in
 * the middle of the view stays there at the same zoom. The returned function
 * fits on demand.
 */
export function useTreeFit({
  containerRef,
  treeRef,
  naturalSize,
  scale,
  setScale,
  rootKey,
  level,
  setLevel,
  canChangeLevel
}: TreeFitOptions) {
  // `measure`: find the level and the scale. `place`: the scale is set, the
  // scroll waits for the commit in which the scaled box has its new size.
  const step = useRef<'measure' | 'place' | null>(null)
  const target = useRef<number | null>(null)
  // Where the fit left the view, and what the reader looks at since.
  const placed = useRef({ left: 0, top: 0 })
  // The view's width at the last fit: small changes add up against it.
  const fittedWidth = useRef(0)
  const seen = useRef<Seen | null>(null)
  const [, rerender] = useReducer((n: number) => n + 1, 0)

  useLayoutEffect(() => {
    step.current = 'measure'
  }, [rootKey])

  useLayoutEffect(() => {
    const container = containerRef.current
    const tree = treeRef.current
    if (!step.current || !container?.clientWidth || !tree) return
    if (step.current === 'measure') {
      const available = container.clientWidth
      if (!fitsReadably(available, tree.offsetWidth) && canChangeLevel()) {
        const fewer = fewerGenerations(level)
        if (fewer !== null) return setLevel(fewer)
      }
      step.current = 'place'
      target.current = fitScale(available, tree.offsetWidth)
      setScale(target.current)
    }
    if (
      scale !== target.current ||
      naturalSize?.width !== tree.offsetWidth ||
      naturalSize.height !== tree.offsetHeight
    )
      return
    step.current = null
    container.scrollTop = 0
    centreOnRoot(container)
    placed.current = { left: container.scrollLeft, top: container.scrollTop }
    fittedWidth.current = container.clientWidth
    seen.current = null
  })

  const fit = () => {
    step.current = 'measure'
    seen.current = null
    if (canChangeLevel()) setLevel(DEFAULT_COLLAPSE_LEVEL)
    rerender()
  }

  // `read` notes the place in view; `resized` answers a new size of the view:
  // true when the tree should be fitted anew, else it has put the place back.
  const viewRef = useRef<{
    read: () => void
    resized: () => boolean
    fit: () => void
  }>({ read: () => {}, resized: () => false, fit: () => {} })
  useLayoutEffect(() => {
    const container = containerRef.current
    const tree = treeRef.current
    if (!container || !tree) return
    const axes = () => ({
      x: {
        view: container.clientWidth,
        content: tree.offsetWidth * scale,
        centred: true
      },
      y: {
        view: container.clientHeight,
        content: tree.offsetHeight * scale,
        centred: false
      }
    })
    // Puts the place back in the middle, following the tree to its new size.
    const putBack = (last: Seen) => {
      const { x, y } = axes()
      const point = {
        x: pointOnResizedTree(last.x, last.treeWidth, tree.offsetWidth),
        y: pointOnResizedTree(last.y, last.treeHeight, tree.offsetHeight)
      }
      const left = scrollForCentre(point.x, x, scale)
      const top = scrollForCentre(point.y, y, scale)
      container.scrollLeft = left
      container.scrollTop = top
      seen.current = {
        ...last,
        ...point,
        treeWidth: tree.offsetWidth,
        treeHeight: tree.offsetHeight,
        width: x.view,
        height: y.view,
        put: {
          left: container.scrollLeft,
          top: container.scrollTop,
          scale,
          short:
            !near(container.scrollLeft, left) || !near(container.scrollTop, top)
        }
      }
    }
    const read = () => {
      if (step.current) return
      const { x, y } = axes()
      const last = seen.current
      // A new size is `resized`'s to handle: the browser may already have cut
      // the scroll offset to fit it.
      if (last && (last.width !== x.view || last.height !== y.view)) return
      const { scrollLeft, scrollTop } = container
      if (
        last?.put &&
        last.put.scale === scale &&
        near(last.put.left, scrollLeft) &&
        near(last.put.top, scrollTop)
      ) {
        // The scaled box has the tree's new size one render later.
        if (last.put.short) putBack(last)
        return
      }
      seen.current = {
        x: centrePoint(scrollLeft, x, scale),
        y: centrePoint(scrollTop, y, scale),
        treeWidth: tree.offsetWidth,
        treeHeight: tree.offsetHeight,
        width: x.view,
        height: y.view,
        moved:
          scale !== target.current ||
          !near(scrollLeft, placed.current.left) ||
          !near(scrollTop, placed.current.top),
        put: null
      }
    }
    const resized = () => {
      const last = seen.current
      if (step.current || !last) return false
      const { x, y } = axes()
      if (last.width === x.view && last.height === y.view) return false
      // Untouched: a new width is a new screen to fit (not while a file is
      // being made of the tree: opening other generations would spoil it),
      // and any other change leaves the view where the fit put it.
      if (!last.moved) {
        if (
          Math.abs(x.view - fittedWidth.current) > SCROLLBAR &&
          !tree.hasAttribute('data-exporting')
        )
          return true
        placed.current = {
          left: container.scrollLeft,
          top: container.scrollTop
        }
        seen.current = { ...last, width: x.view, height: y.view }
        return false
      }
      putBack(last)
      return false
    }
    viewRef.current = { read, resized, fit }
    read()
  })

  const hasTree = rootKey !== ''
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let timer: ReturnType<typeof setTimeout> | undefined
    // Runs before the new size is painted, so the place never jumps.
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      if (viewRef.current.resized())
        timer = setTimeout(() => {
          if (viewRef.current.resized()) viewRef.current.fit()
        }, 100)
    })
    observer.observe(container)
    const onScroll = () => viewRef.current.read()
    container.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      container.removeEventListener('scroll', onScroll)
    }
  }, [containerRef, hasTree])

  return fit
}
