'use client'

import { useMemo, type ReactNode } from 'react'

import { ConnectorProvider } from '@/lib/data/ConnectorProvider'

import { browserConnector } from './browserConnector'

/** The web version's data source for the screens below: Supabase, as the signed-in user. */
export function CloudConnectorProvider({ children }: { children: ReactNode }) {
  const connector = useMemo(() => browserConnector(), [])
  return <ConnectorProvider connector={connector}>{children}</ConnectorProvider>
}
