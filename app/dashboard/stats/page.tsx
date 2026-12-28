import T from '@/components/layout/T'
import FamilyStatsView from '@/components/stats/FamilyStatsView'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/stats')

// The page loads its data in the browser (components/stats/FamilyStatsView.tsx).
export default function StatsPage() {
  return (
    <div className='relative flex w-full flex-1 flex-col pb-12'>
      <div className='relative z-20 mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8'>
        <h1 className='font-display text-title font-semibold text-ink'>
          <T k='statsPageTitle' />
        </h1>
        <p className='mt-1 text-sm text-ink-muted'>
          <T k='statsPageDescription' />
        </p>
      </div>

      <FamilyStatsView />
    </div>
  )
}
