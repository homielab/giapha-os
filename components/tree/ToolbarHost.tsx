'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const PAGE_SLOT = 'tree-toolbar-portal'

const makeHost = () => {
  if (typeof document === 'undefined') return null
  const host = document.createElement('div')
  host.className = 'contents'
  return host
}

/**
 * Draws a view's toolbar in the page's toolbar row, or where it is rendered
 * (`inPlace`: full screen hides that row, or the page has none). The toolbar
 * lives in one element that is moved between the two, so going to full screen
 * and back never remounts it: an export that is running goes on.
 */
export default function ToolbarHost({
  inPlace = false,
  children
}: {
  inPlace?: boolean
  children: React.ReactNode
}) {
  const here = useRef<HTMLDivElement>(null)
  const [host] = useState(makeHost)

  // After every render: the page's row can be drawn anew by its own parent.
  useLayoutEffect(() => {
    const pageSlot = inPlace ? null : document.getElementById(PAGE_SLOT)
    const target = pageSlot ?? here.current
    if (host && target && host.parentElement !== target)
      target.appendChild(host)
  })
  useEffect(() => () => host?.remove(), [host])

  return (
    <>
      <div ref={here} className='contents' />
      {host && createPortal(children, host)}
    </>
  )
}
