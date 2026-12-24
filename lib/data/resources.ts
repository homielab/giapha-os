import { loadEventSources } from '@/services/events'

import type { Resource } from './cache'

// What the screens load in the browser. One constant per resource: `useData` tells them
// apart by `key` and reloads them when one of `tables` is written.

/** Members with a birthday or a death anniversary, the family's events and the halls. */
export const eventSources: Resource<
  Awaited<ReturnType<typeof loadEventSources>>
> = {
  key: 'eventSources',
  tables: ['persons', 'custom_events', 'ancestral_halls'],
  load: (connector) => loadEventSources(connector.gateway)
}
