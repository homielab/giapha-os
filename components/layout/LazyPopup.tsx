'use client'

import {
  cloneElement,
  createElement,
  useState,
  type ComponentProps,
  type ReactElement
} from 'react'

import PartLoadingDialog from '@/components/layout/PartLoadingDialog'
import { usePartLoad } from '@/hooks/usePartLoad'
import { preloadProps, useLoadedPart, type LazyPart } from '@/lib/lazyPart'

/** What a menu or panel gets from `LazyPopup`. */
export interface LazyPopupProps {
  /** The button, for `render` of the trigger. */
  trigger: ReactElement
  /** Goes on the root: the menu is on the page because its button was pressed. */
  defaultOpen: true
}

interface LazyPopupOwnProps<P> {
  part: LazyPart<P & LazyPopupProps>
  /** The props of the menu itself. */
  props: P
  /** The button that opens it; `loading` while the code is on its way. */
  trigger: (loading: boolean) => ReactElement<ComponentProps<'button'>>
  popup: 'menu' | 'dialog'
  label: string
}

/**
 * A menu or panel whose code is fetched the first time its button is pressed (or sooner,
 * when the pointer or the focus reaches it). The button shows the wait; when the code
 * does not come, a dialog says so.
 */
export default function LazyPopup<P extends object>({
  part,
  props,
  trigger,
  popup,
  label
}: LazyPopupOwnProps<P>) {
  const Part = useLoadedPart(part)
  const { state, start } = usePartLoad(part)
  const [phase, setPhase] = useState<'closed' | 'waiting' | 'opened'>('closed')
  const [button, setButton] = useState<HTMLElement | null>(null)

  if (Part && phase === 'opened') {
    return createElement(Part, {
      ...props,
      trigger: trigger(false),
      defaultOpen: true
    })
  }

  const waiting = phase === 'waiting'
  const failed = waiting && state !== 'loading'
  const open = (pressed: HTMLElement | null) => {
    if (part.current()) return setPhase('opened')
    setButton(pressed)
    setPhase('waiting')
    void start(() => {
      // Someone who went on to something else is not pulled back.
      const focused = document.activeElement
      const stayed =
        !focused || focused === document.body || focused === pressed
      setPhase((now) => (now === 'waiting' && stayed ? 'opened' : 'closed'))
    })
  }

  return (
    <>
      {cloneElement(trigger(waiting && !failed), {
        ...preloadProps(part),
        'aria-haspopup': popup,
        'aria-expanded': false,
        onClick: (e) => {
          if (!waiting) open(e.currentTarget)
        },
        // A menu button opens with the arrow keys too
        onKeyDown: (e) => {
          if (popup !== 'menu' || !/^Arrow(Down|Up)$/.test(e.key)) return
          e.preventDefault()
          if (!waiting) open(e.currentTarget)
        }
      })}
      {failed && (
        <PartLoadingDialog
          label={label}
          state={state}
          onRetry={() => open(button)}
          onClose={() => setPhase('closed')}
        />
      )}
    </>
  )
}
