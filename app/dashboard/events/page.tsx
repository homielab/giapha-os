import { Suspense } from 'react'

import EventsView from '@/components/events/EventsView'
import T from '@/components/layout/T'
import LazyMemberDetailModal from '@/components/modal/LazyMemberDetailModal'
import { MemberListProvider } from '@/context/MemberListContext'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/events')

// The page loads its data in the browser (components/events/EventsView.tsx).
export default function EventsPage() {
  return (
    <Suspense fallback={null}>
      <MemberListProvider>
        <div className='relative flex w-full flex-1 flex-col pb-12'>
          <div className='relative z-20 mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8'>
            <h1 className='font-display text-title font-semibold text-ink'>
              <T k='eventsTitle' />
            </h1>
            <p className='mt-1 text-sm text-ink-muted'>
              <T k='eventsDescription' />
            </p>
          </div>

          <EventsView />
        </div>

        {/* Modal for member details when clicking an event card */}
        <LazyMemberDetailModal />
      </MemberListProvider>
    </Suspense>
  )
}
