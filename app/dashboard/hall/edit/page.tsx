import { Suspense } from 'react'

import HallEditView from '@/components/hall/HallEditView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/hall/edit')

// The page loads its data in the browser (components/hall/HallEditView.tsx).
export default function HallEditPage() {
  return (
    <Suspense fallback={null}>
      <HallEditView />
    </Suspense>
  )
}
