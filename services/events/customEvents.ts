import type { Gateway } from '@/connectors'
import { checkTextLength, MAX_NAME, MAX_NOTE } from '@/core/members/limits'
import { customEventsRepository } from '@/repositories'
import type { CustomEventRecurrence } from '@/utils/eventHelpers'

/** Thrown when the database accepted the request but changed no row (not allowed, or gone). */
export class CustomEventNotAllowedError extends Error {
  constructor() {
    super('Custom event not changed')
    this.name = 'CustomEventNotAllowedError'
  }
}

export interface CustomEventPayload {
  name: string
  event_date: string
  location: string | null
  content: string | null
  recurrence?: CustomEventRecurrence
}

/**
 * Adds a custom event, or changes the one with `eventId`. Only its creator or an admin may
 * change an event: a change that touches no row throws `CustomEventNotAllowedError`. A name,
 * location or content over the backup limits throws `TextTooLongError` before anything is
 * saved.
 */
export async function saveCustomEvent(
  gateway: Gateway,
  payload: CustomEventPayload,
  eventId?: string
): Promise<void> {
  checkTextLength('eventName', payload.name, MAX_NAME)
  checkTextLength('location', payload.location, MAX_NOTE)
  checkTextLength('details', payload.content, MAX_NOTE)
  const events = customEventsRepository(gateway)
  if (!eventId) return events.create(payload)
  if (!(await events.update(eventId, payload)))
    throw new CustomEventNotAllowedError()
}

export async function deleteCustomEvent(
  gateway: Gateway,
  eventId: string
): Promise<void> {
  if (!(await customEventsRepository(gateway).remove(eventId)))
    throw new CustomEventNotAllowedError()
}
