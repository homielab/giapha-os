import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore
} from 'react'

const noSubscribe = () => () => {}
/** Whether one of the two ways below works in this browser. */
const canShowFullscreen = () =>
  document.fullscreenEnabled === true || 'showPopover' in HTMLElement.prototype

/**
 * Shows an element on the whole screen. Where the browser has no full screen
 * for elements (iPhone, some app windows) the element covers the page instead,
 * as a manual popover: that puts it above everything without moving it, and
 * dialogs opened later still show on top. Esc leaves both. `isSupported` is
 * false where neither exists: show no button there.
 */
export function useFullscreen(ref: React.RefObject<HTMLElement | null>) {
  const [isNative, setIsNative] = useState(false)
  const [isCover, setIsCover] = useState(false)
  const isSupported = useSyncExternalStore(
    noSubscribe,
    canShowFullscreen,
    () => true
  )

  useEffect(() => {
    const onChange = () =>
      setIsNative(
        ref.current !== null && document.fullscreenElement === ref.current
      )
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [ref])

  useLayoutEffect(() => {
    const el = ref.current
    if (!isCover || !el) return
    el.setAttribute('popover', 'manual')
    el.showPopover()
    return () => el.removeAttribute('popover')
  }, [ref, isCover])

  const isFullscreen = isNative || isCover

  useEffect(() => {
    if (!isFullscreen) return
    // On window, so an open menu or dialog handles its own Esc first. Most
    // browsers leave their full screen themselves, without a key event.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (document.querySelector('dialog[open]')) return
      setIsCover(false)
      if (document.fullscreenElement) void document.exitFullscreen()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isFullscreen])

  const toggle = async () => {
    const el = ref.current
    if (!el) return
    if (isCover) return setIsCover(false)
    if (document.fullscreenElement === el) return document.exitFullscreen()
    try {
      if (!el.requestFullscreen) throw new Error('not supported')
      await el.requestFullscreen()
    } catch {
      if ('showPopover' in el) setIsCover(true)
    }
  }

  return { isFullscreen, isSupported, toggle }
}
