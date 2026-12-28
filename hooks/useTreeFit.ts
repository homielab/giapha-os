import { useEffect, useLayoutEffect, useReducer, useRef } from 'react'

import {
  DEFAULT_COLLAPSE_LEVEL,
  fewerGenerations,
  fitScale,
  fitsReadably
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
 * while the user has not zoomed. The returned function does it on demand.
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
  })

  const fit = () => {
    step.current = 'measure'
    if (canChangeLevel()) setLevel(DEFAULT_COLLAPSE_LEVEL)
    rerender()
  }

  const refitRef = useRef(() => {})
  useLayoutEffect(() => {
    refitRef.current = () => {
      if (scale === target.current) fit()
    }
  })

  const hasTree = rootKey !== ''
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let width = container.clientWidth
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new ResizeObserver(() => {
      if (Math.abs(container.clientWidth - width) <= SCROLLBAR) return
      width = container.clientWidth
      clearTimeout(timer)
      timer = setTimeout(() => refitRef.current(), 100)
    })
    observer.observe(container)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [containerRef, hasTree])

  return fit
}
