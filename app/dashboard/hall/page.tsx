import { Suspense } from 'react'

import HallView from '@/components/hall/HallView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/hall')

// The page loads its data in the browser (components/hall/HallView.tsx).
export default function HallPage() {
  return (
    <Suspense fallback={null}>
      <HallView />
    </Suspense>
  )
}
