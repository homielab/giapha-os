import type { Metadata } from 'next'
import { Suspense } from 'react'

import DashboardHome from '@/components/DashboardHome'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('dashboard') }
}

// The page loads its data in the browser (components/DashboardHome.tsx).
export default function DashboardLaunchpad() {
  return (
    <Suspense fallback={null}>
      <DashboardHome />
    </Suspense>
  )
}
