'use client'

import LoadingComponent from '@/components/layout/LoadingComponent'
import FamilyStats from '@/components/stats/FamilyStats'
import { useData } from '@/lib/data/ConnectorProvider'
import { familyStats } from '@/lib/data/resources'

/** The family in numbers, loaded in the browser. */
export default function FamilyStatsView() {
  const { data, error } = useData(familyStats)

  if (!data) {
    // The route's error screen; its "try again" starts a fresh load.
    if (error !== undefined) throw error
    return <LoadingComponent />
  }

  return (
    <main className='mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 lg:px-8'>
      <FamilyStats stats={data} />
    </main>
  )
}
