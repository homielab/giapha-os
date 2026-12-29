'use client'

import { EmptyState } from '@homielab/vui-react/empty-state'
import { PlusIcon } from '@homielab/vui-react/icons'
import { useMemo, useState } from 'react'

import CalendarExportMenu from '@/components/events/CalendarExportMenu'
import EventCard from '@/components/events/EventCard'
import EventFilters, {
  type EventFilter
} from '@/components/events/EventFilters'
import CustomEventModal from '@/components/modal/CustomEventModal'
import { solarToLunar } from '@/core/lunar/lunarCalendar'
import { useI18n } from '@/lib/i18n/useI18n'
import { canEditCustomEvent } from '@/utils/customEventMutations'
import { vnToday } from '@/utils/dateHelpers'
import { groupEventsByMonth, monthHeading } from '@/utils/eventGroups'
import {
  computeEvents,
  CustomEventRecord,
  FamilyEvent,
  filterVisibleEvents,
  isUpcomingEvent
} from '@/utils/eventHelpers'

interface EventsListProps {
  persons: {
    id: string
    full_name: string
    birth_year: number | null
    birth_month: number | null
    birth_day: number | null
    death_year: number | null
    death_month: number | null
    death_day: number | null
    death_lunar_year: number | null
    death_lunar_month: number | null
    death_lunar_day: number | null
    is_deceased: boolean
  }[]
  customEvents?: CustomEventRecord[]
  currentUserId?: string | null
  isAdmin?: boolean
  /** False for the shared read-only account: no "add event" button. */
  canAdd?: boolean
}

const EMPTY_CUSTOM_EVENTS: CustomEventRecord[] = []

export default function EventsList({
  persons,
  customEvents = EMPTY_CUSTOM_EVENTS,
  currentUserId = null,
  isAdmin = false,
  canAdd = true
}: EventsListProps) {
  const { t, locale } = useI18n()
  const [filter, setFilter] = useState<EventFilter>('all')
  const [showCount, setShowCount] = useState(20)
  const [showDeceasedBirthdays, setShowDeceasedBirthdays] = useState(false)

  // Custom Event Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCustomEvent, setEditingCustomEvent] =
    useState<CustomEventRecord | null>(null)

  const handleOpenEditModal = (event: FamilyEvent) => {
    const rawEvent = customEvents.find((ce) => ce.id === event.personId)
    if (rawEvent && canEditCustomEvent(rawEvent, currentUserId, isAdmin)) {
      setEditingCustomEvent(rawEvent)
      setIsModalOpen(true)
    }
  }

  const canEditEvent = (eventId: string | null) => {
    const rawEvent = customEvents.find((ce) => ce.id === eventId)
    return Boolean(
      rawEvent && canEditCustomEvent(rawEvent, currentUserId, isAdmin)
    )
  }

  const handleOpenCreateModal = () => {
    setEditingCustomEvent(null)
    setIsModalOpen(true)
  }

  const [todayDate] = useState(() => {
    const today = vnToday()
    const weekdays = [
      t('weekdaySunday'),
      t('weekdayMonday'),
      t('weekdayTuesday'),
      t('weekdayWednesday'),
      t('weekdayThursday'),
      t('weekdayFriday'),
      t('weekdaySaturday')
    ]
    const dayOfWeek = weekdays[today.getDay()]
    const solarStr = t('todaySolarDate', {
      weekday: dayOfWeek,
      day: today.getDate(),
      month: today.getMonth() + 1,
      year: today.getFullYear()
    })
    let lunarStr = ''
    const lunar = solarToLunar(
      today.getFullYear(),
      today.getMonth() + 1,
      today.getDate()
    )
    if (lunar) {
      const lMonth = lunar.month.toString().padStart(2, '0')
      const lDay = lunar.day.toString().padStart(2, '0')
      lunarStr = `${lDay}/${lMonth}${lunar.leap ? t('leapMonth') : ''}${t('lunarSuffix')}`
    }
    return { solar: solarStr, lunar: lunarStr }
  })

  const allEvents = useMemo(
    () => computeEvents(persons, customEvents, vnToday()),
    [persons, customEvents]
  )

  const visibleEvents = useMemo(
    () => filterVisibleEvents(allEvents, { showDeceasedBirthdays }),
    [allEvents, showDeceasedBirthdays]
  )

  const filtered = useMemo(() => {
    let result = visibleEvents
    if (filter === 'past') {
      // Past tab: all event types from the past year
      return result
        .filter((e) => e.daysUntil < 0 && e.daysUntil >= -365)
        .sort((a, b) => b.daysUntil - a.daysUntil) // most recent first
    }
    if (filter !== 'all') {
      result = result.filter((e) => e.type === filter)
    }
    // Only show upcoming events (daysUntil >= 0) for non-past tabs
    return result.filter(isUpcomingEvent)
  }, [visibleEvents, filter])

  const visible = filtered.slice(0, showCount)

  const todayCount = visibleEvents.filter((e) => e.daysUntil === 0).length
  const soonCount = visibleEvents.filter(
    (e) => e.daysUntil > 0 && e.daysUntil <= 7
  ).length

  let position = 0

  return (
    <div className='space-y-4'>
      {/* Today, and what can be done */}
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='min-w-0'>
          <p className='text-sm text-ink'>
            {todayDate.solar}
            {todayDate.lunar && (
              <span className='whitespace-nowrap text-ink-muted'>
                {' '}
                · {todayDate.lunar}
              </span>
            )}
          </p>
          {(todayCount > 0 || soonCount > 0) && (
            <p className='text-small text-ink-muted'>
              {todayCount > 0 && (
                <span className='font-medium text-ink'>
                  {t('eventsToday', { count: todayCount })}
                </span>
              )}
              {todayCount > 0 && soonCount > 0 && ' · '}
              {soonCount > 0 && t('eventsNext7Days', { count: soonCount })}
            </p>
          )}
        </div>
        <div className='flex shrink-0 gap-2'>
          {canAdd && (
            <button
              type='button'
              onClick={handleOpenCreateModal}
              className='vui-btn flex-1 whitespace-nowrap sm:flex-none'
              data-variant='primary'>
              <PlusIcon className='size-5' aria-hidden='true' />
              <span>{t('addEvent')}</span>
            </button>
          )}
          <CalendarExportMenu persons={persons} customEvents={customEvents} />
        </div>
      </div>

      <div>
        <EventFilters
          filter={filter}
          onFilter={(next) => {
            setFilter(next)
            setShowCount(20)
          }}
          showDeceasedBirthdays={showDeceasedBirthdays}
          onShowDeceasedBirthdays={setShowDeceasedBirthdays}
        />
        <p
          role='status'
          aria-live='polite'
          className='mt-1 text-small text-ink-muted'>
          {t('eventCount', { count: filtered.length })}
          {filter === 'past' ? t('eventPastYear') : ''}
        </p>
      </div>

      {/* Event list, month by month */}
      {visible.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title={t('noEvents')}
          description={t('noEventsHint')}
        />
      ) : (
        <div className='space-y-5'>
          {groupEventsByMonth(visible).map((group) => (
            <section key={group.key} aria-labelledby={`events-${group.key}`}>
              <h2
                id={`events-${group.key}`}
                className='mb-2 font-display text-sm font-semibold text-ink'>
                {monthHeading(group.year, group.month, locale)}
              </h2>
              <div className='space-y-1.5'>
                {group.events.map((event) => (
                  <EventCard
                    key={`${event.personId}-${event.type}-${event.nextOccurrence.getTime()}`}
                    event={event}
                    index={position++}
                    canEdit={
                      event.type !== 'custom_event' ||
                      canEditEvent(event.personId)
                    }
                    onEditCustomEvent={handleOpenEditModal}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Load more */}
      {filtered.length > showCount && (
        <button
          type='button'
          onClick={() => setShowCount((n) => n + 20)}
          className='vui-btn w-full'
          data-variant='secondary'>
          {t('loadMoreEvents', { count: filtered.length - showCount })}
        </button>
      )}

      <CustomEventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        eventToEdit={editingCustomEvent}
      />
    </div>
  )
}
