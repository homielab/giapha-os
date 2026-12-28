import { Suspense } from 'react'

import NewMemberView from '@/components/member/NewMemberView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/members/new')

// The page loads its data in the browser (components/member/NewMemberView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <NewMemberView />
    </Suspense>
  )
}
