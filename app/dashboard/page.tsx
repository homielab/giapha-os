import { Suspense } from 'react'

import DashboardHome from '@/components/DashboardHome'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard')

// The page loads its data in the browser (components/DashboardHome.tsx).
export default function DashboardLaunchpad() {
  return (
    <Suspense fallback={null}>
      <DashboardHome />
    </Suspense>
  )
}
