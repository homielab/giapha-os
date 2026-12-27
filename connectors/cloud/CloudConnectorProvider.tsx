'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, type ReactNode } from 'react'

import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import { onceSettled } from '@/lib/data/settled'

import { browserConnector } from './browserConnector'

/**
 * The web version's data source for the screens below: Supabase, as the signed-in user.
 *
 * Some pages are still rendered on the server, and Next keeps them in the browser for
 * Back and Forward. `router.refresh()` drops those copies, so a page reached again after
 * a write shows it. It is a request to the server, so the writes of one save, or of a
 * list written row by row, share one: it is sent once they have settled.
 */
export function CloudConnectorProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const connector = useMemo(() => browserConnector(), [])
  const dropServerPages = useMemo(
    () => onceSettled(() => router.refresh()),
    [router]
  )
  // Leaving with a refresh still waiting: send it now rather than lose it.
  useEffect(() => dropServerPages.flush, [dropServerPages])
  return (
    <ConnectorProvider connector={connector} onWrite={dropServerPages}>
      {children}
    </ConnectorProvider>
  )
}
