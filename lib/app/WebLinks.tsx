'use client'

import { useEffect } from 'react'

import { inShell, openLink } from './shell'

/**
 * In the desktop app a link to a website opens in the system's browser: the window never
 * leaves the app's own pages. Renders nothing.
 */
export default function WebLinks() {
  useEffect(() => {
    if (!inShell()) return
    const onClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element ? event.target.closest('a') : null
      const href = link?.getAttribute('href')
      if (!href || !/^https?:\/\//i.test(href)) return
      event.preventDefault()
      void openLink(href)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  return null
}
