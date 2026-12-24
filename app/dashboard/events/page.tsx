import { Suspense } from 'react'

import EventsList from '@/components/EventsList'
import MemberDetailModal from '@/components/modal/MemberDetailModal'
import { MemberListProvider } from '@/context/MemberListContext'
import { getServerTranslations } from '@/lib/i18n/server'
import { loadEventSources } from '@/services/events'
import { ceremonyEvents } from '@/utils/hall'
import { getGateway } from '@/utils/supabase/gateway'
import { getIsAdmin, getUser } from '@/utils/supabase/queries'

export async function generateMetadata() {
  const { t } = await getServerTranslations()
  return { title: t('eventsTitle') }
}

export default async function EventsPage() {
  const [{ t }, gateway, user, isAdmin] = await Promise.all([
    getServerTranslations(),
    getGateway(),
    getUser(),
    getIsAdmin()
  ])

  const sources = await loadEventSources(gateway)
  const persons = sources.persons
  const customEvents = [
    ...sources.customEvents,
    // The yearly ceremonies of the ancestral hall.
    ...ceremonyEvents(sources.halls.halls)
  ]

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

          <main className='mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6 lg:px-8'>
            <EventsList
              persons={persons}
              customEvents={customEvents}
              currentUserId={user?.id ?? null}
              isAdmin={Boolean(isAdmin)}
            />
          </main>
        </div>

        {/* Modal for member details when clicking an event card */}
        <MemberDetailModal />
      </MemberListProvider>
    </Suspense>
  )
}
