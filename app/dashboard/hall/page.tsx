import type { Metadata } from 'next'
import { Suspense } from 'react'

import HallView from '@/components/hall/HallView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('hallTitle') }
}

// The page loads its data in the browser (components/hall/HallView.tsx).
export default function HallPage() {
  return (
    <Suspense fallback={null}>
      <HallView />
    </Suspense>
  )
}
