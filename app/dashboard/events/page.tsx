import { Suspense } from 'react'

import EventsView from '@/components/events/EventsView'
import MemberDetailModal from '@/components/modal/MemberDetailModal'
import { MemberListProvider } from '@/context/MemberListContext'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata() {
  const { t } = await getServerTranslations()
  return { title: t('eventsTitle') }
}

// The page loads its data in the browser (components/events/EventsView.tsx).
export default async function EventsPage() {
  const { t } = await getServerTranslations()

  return (
    <Suspense fallback={null}>
      <MemberListProvider>
        <div className='relative flex w-full flex-1 flex-col pb-12'>
          <div className='relative z-20 mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8'>
            <h1 className='font-display text-title font-semibold text-ink'>
              {t('eventsTitle')}
            </h1>
            <p className='mt-1 text-sm text-ink-muted'>
              {t('eventsDescription')}
            </p>
          </div>

          <EventsView />
        </div>

        {/* Modal for member details when clicking an event card */}
        <MemberDetailModal />
      </MemberListProvider>
    </Suspense>
  )
}
