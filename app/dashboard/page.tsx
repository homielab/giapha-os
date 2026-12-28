import { Suspense } from 'react'

import DashboardHome from '@/components/home/DashboardHome'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard')

// The page loads its data in the browser (components/home/DashboardHome.tsx).
export default function DashboardLaunchpad() {
  return (
    <Suspense fallback={null}>
      <DashboardHome />
    </Suspense>
  )
}
