import { Suspense } from 'react'

import LineageView from '@/components/lineage/LineageView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/lineage')

// The page loads its data in the browser (components/lineage/LineageView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <LineageView />
    </Suspense>
  )
}
