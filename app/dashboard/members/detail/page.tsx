import { Suspense } from 'react'

import MemberDetailView from '@/components/member/MemberDetailView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/members/detail')

// The page loads its data in the browser (components/member/MemberDetailView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <MemberDetailView />
    </Suspense>
  )
}
