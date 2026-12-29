import { useCallback, useRef, useState } from 'react'

import type { PartLoadState } from '@/components/layout/PartLoadingDialog'
import type { LazyPart } from '@/lib/lazyPart'

/**
 * Fetches the code of `part` and follows how that goes. A second failure in a row while
 * online means the files are gone (a new version was deployed since the page opened):
 * only loading the page again helps, so the state says `failedAgain`.
 */
export function usePartLoad<P>(part: LazyPart<P>) {
  const [state, setState] = useState<PartLoadState>('loading')
  const failures = useRef(0)

  const start = useCallback(
    async (onLoaded?: () => void) => {
      setState('loading')
      try {
        await part.load()
        failures.current = 0
      } catch (error) {
        console.error('Could not load a part of the page:', error)
        failures.current = navigator.onLine ? failures.current + 1 : 0
        setState(failures.current > 1 ? 'failedAgain' : 'failed')
        return
      }
      onLoaded?.()
    },
    [part]
  )

  return { state, start }
}
