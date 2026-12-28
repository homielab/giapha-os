'use client'

import { useEffect } from 'react'

import { useInvalidate } from './ConnectorProvider'
import { watchResign } from './resign'

/**
 * Mounted by the app below the data source of a family's site: before the signed
 * addresses of the photos run out, the lists load again and bring new ones.
 */
export default function SignedUrlRefresh() {
  const invalidate = useInvalidate()
  useEffect(() => watchResign(() => invalidate()), [invalidate])
  return null
}
