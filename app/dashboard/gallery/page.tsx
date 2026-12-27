import type { Metadata } from 'next'
import { Suspense } from 'react'

import GalleryView from '@/components/GalleryView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return {
    title: t('galleryTitle'),
    description: t('galleryDescription')
  }
}

// The page loads its data in the browser (components/GalleryView.tsx).
export default function GalleryPage() {
  return (
    <Suspense fallback={null}>
      <GalleryView />
    </Suspense>
  )
}
