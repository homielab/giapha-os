import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore
} from 'react'

const noSubscribe = () => () => {}
const canCoverPage = () => 'showPopover' in HTMLElement.prototype

/**
 * Shows an element on the whole screen: it covers the page as a manual popover, above
 * everything without moving it, and the page goes full screen where the browser allows
 * it (not on iPhone and in some app windows). The page, not the element: a browser lets
 * nothing outside a full-screen element be used, dialogs included. Esc leaves both.
 * `isSupported` is false where the browser has no popovers: show no button there.
 */
export function useFullscreen(ref: React.RefObject<HTMLElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const isSupported = useSyncExternalStore(
    noSubscribe,
    canCoverPage,
    () => true
  )

  useLayoutEffect(() => {
    const el = ref.current
    if (!isFullscreen || !el) return
    el.setAttribute('popover', 'manual')
    el.showPopover()
    return () => el.removeAttribute('popover')
  }, [ref, isFullscreen])

  useEffect(() => {
    if (!isFullscreen) return
    const onChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false)
    }
    // On window, so an open menu or dialog handles its own Esc first. Most
    // browsers leave their full screen themselves, without a key event.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented)
        setIsFullscreen(false)
    }
    // Popovers cover dialogs and popups, which are added at the end of <body>. Raise
    // each one opened meanwhile. It stays raised until it is removed, also when the
    // full screen ends first.
    const observer = new MutationObserver((records) => {
      for (const node of records.flatMap((record) => [...record.addedNodes])) {
        if (!(node instanceof HTMLElement)) continue
        if (!node.matches('[data-base-ui-portal]') || node.popover) continue
        node.popover = 'manual'
        node.showPopover()
      }
    })
    document.addEventListener('fullscreenchange', onChange)
    window.addEventListener('keydown', onKeyDown)
    observer.observe(document.body, { childList: true })
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      window.removeEventListener('keydown', onKeyDown)
      observer.disconnect()
      if (document.fullscreenElement) void document.exitFullscreen()
    }
  }, [isFullscreen])

  const toggle = async () => {
    if (isFullscreen) return setIsFullscreen(false)
    try {
      await document.documentElement.requestFullscreen()
    } catch {
      // Not supported or refused: covering the page is enough
    }
    setIsFullscreen(true)
  }

  return { isFullscreen, isSupported, toggle }
}
