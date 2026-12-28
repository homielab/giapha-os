import { Suspense } from 'react'

import MemberEditView from '@/components/member/MemberEditView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/members/edit')

// The page loads its data in the browser (components/member/MemberEditView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <MemberEditView />
    </Suspense>
  )
}
