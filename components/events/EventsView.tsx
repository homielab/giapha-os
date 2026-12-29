'use client'

import { useMemo } from 'react'

import EventsList from '@/components/events/EventsList'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { eventSources } from '@/lib/data/resources'
import { ceremonyEvents } from '@/utils/hall'

/**
 * The events of the family, loaded in the browser. Adding, changing or deleting an event
 * writes through the connector, which loads the list again.
 */
export default function EventsView() {
  const { session } = useAppConfig()
  const { data, error } = useData(eventSources)

  const customEvents = useMemo(
    () =>
      data && [
        ...data.customEvents,
        // The yearly ceremonies of the ancestral hall.
        ...ceremonyEvents(data.halls.halls)
      ],
    [data]
  )

  if (!data || !customEvents) {
    // The route's error screen; its "try again" starts a fresh load.
    if (error !== undefined) throw error
    return <LoadingComponent />
  }

  return (
    <main className='mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6 lg:px-8'>
      <EventsList
        persons={data.persons}
        customEvents={customEvents}
        currentUserId={session.userId}
        isAdmin={session.isAdmin}
        canAdd={!session.isGuest}
      />
    </main>
  )
}
