import { useEffect, useEffectEvent } from 'react'

import { watchBackGesture } from '@/utils/backGesture'

/**
 * The `onOpenChange` of a `Dialog` or `AlertDialog` whose owner decides whether it
 * closes. Esc, a press outside, the corner button and the phone's back gesture all
 * call `onRequestClose`, which closes the dialog, ignores the request (work in
 * progress) or asks first (a form with unsaved changes).
 */
export function useDialogClose(open: boolean, onRequestClose: () => void) {
  const onBack = useEffectEvent(onRequestClose)
  useEffect(() => {
    if (!open) return
    return watchBackGesture(() => onBack())
  }, [open])

  return (nextOpen: boolean, details: { event: Event }) => {
    // An Esc that something inside already used, such as an open picker list
    if (nextOpen || details.event.defaultPrevented) return
    onRequestClose()
  }
}
