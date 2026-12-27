import type { Metadata } from 'next'
import { Suspense } from 'react'

import LineageBookLoader from '@/components/lineage/LineageBookLoader'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('lineageBookTitle') }
}

// The page loads its data in the browser (components/lineage/LineageBookLoader.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <LineageBookLoader />
    </Suspense>
  )
}
