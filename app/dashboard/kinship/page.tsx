import { Suspense } from 'react'

import KinshipView from '@/components/kinship/KinshipView'
import T from '@/components/layout/T'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/kinship')

// The page loads its data in the browser (components/kinship/KinshipView.tsx).
export default function KinshipPage() {
  return (
    <div className='relative flex w-full flex-1 flex-col pb-12'>
      <div className='relative z-20 mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8'>
        <h1 className='font-display text-title font-semibold text-ink'>
          <T k='kinshipPageTitle' />
        </h1>
        <p className='mt-1 text-sm text-ink-muted'>
          <T k='kinshipPageDescription' />
        </p>
      </div>

      <Suspense fallback={null}>
        <KinshipView />
      </Suspense>
    </div>
  )
}
