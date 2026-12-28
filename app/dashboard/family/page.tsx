import FamilyView from '@/components/family/FamilyView'
import T from '@/components/layout/T'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/family')

// The page loads its data in the browser (components/family/FamilyView.tsx).
export default function FamilyIntroductionPage() {
  return (
    <main className='mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8'>
      <h1 className='font-display text-title font-semibold text-ink'>
        <T k='familyIntroTitle' />
      </h1>
      <p className='mt-1 mb-6 text-sm text-ink-muted'>
        <T k='familyIntroDescription' />
      </p>
      <FamilyView />
    </main>
  )
}
