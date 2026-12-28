import { Suspense } from 'react'

import GalleryView from '@/components/gallery/GalleryView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/gallery', {
  description: 'galleryDescription'
})

// The page loads its data in the browser (components/gallery/GalleryView.tsx).
export default function GalleryPage() {
  return (
    <Suspense fallback={null}>
      <GalleryView />
    </Suspense>
  )
}
