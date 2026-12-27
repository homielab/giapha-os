import type { Metadata } from 'next'
import { Suspense } from 'react'

import HallEditView from '@/components/hall/HallEditView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('hallEditTitle') }
}

// The page loads its data in the browser (components/hall/HallEditView.tsx).
export default function HallEditPage() {
  return (
    <Suspense fallback={null}>
      <HallEditView />
    </Suspense>
  )
}
