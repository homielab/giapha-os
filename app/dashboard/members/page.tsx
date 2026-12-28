import { Suspense } from 'react'

import MembersView from '@/components/member/MembersView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/members')

// The page loads its data in the browser (components/member/MembersView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <MembersView />
    </Suspense>
  )
}
