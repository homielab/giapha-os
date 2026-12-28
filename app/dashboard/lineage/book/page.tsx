import { Suspense } from 'react'

import LineageBookLoader from '@/components/lineage/LineageBookLoader'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/lineage/book')

// The page loads its data in the browser (components/lineage/LineageBookLoader.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <LineageBookLoader />
    </Suspense>
  )
}
