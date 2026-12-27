import type { Metadata } from 'next'
import { Suspense } from 'react'

import LineageView from '@/components/lineage/LineageView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('lineagePageTitle') }
}

// The page loads its data in the browser (components/lineage/LineageView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <LineageView />
    </Suspense>
  )
}
