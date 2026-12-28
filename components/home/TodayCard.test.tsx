import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import TodayCard from '@/components/home/TodayCard'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'
import { eventHref, type FamilyEvent } from '@/utils/eventHelpers'

const event = (id: number): FamilyEvent => ({
  personId: `p${id}`,
  personName: `Person ${id}`,
  type: 'death_anniversary',
  nextOccurrence: new Date(2026, 11, 29),
  daysUntil: 0,
  eventDateLabel: '20/11',
  originYear: null,
  originMonth: null,
  originDay: null,
  isDeceased: true
})

const render = (
  events: FamilyEvent[] | null,
  offerAtHall: { evt: FamilyEvent; href: string }[] = []
) =>
  renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: messages.vi,
        setLocale: () => {},
        t: (key, values) => interpolate(messages.vi[key], values)
      }}>
      <TodayCard events={events} halls={[]} offerAtHall={offerAtHall} />
    </I18nContext.Provider>
  )

describe('the date card on the home page', () => {
  test('says it is loading until the events are known', () => {
    expect(render(null)).toContain('role="status"')
    expect(render([])).not.toContain('role="status"')
  })

  test('without events it still leads to the year of events', () => {
    const html = render([])
    expect(html).toContain(messages.vi.noUpcomingEvents)
    expect(html.match(/<a /g)).toHaveLength(1)
    expect(html).toContain('href="/dashboard/events"')
  })

  test('lists some events, counts the rest and links to the hall', () => {
    const events = [1, 2, 3, 4, 5, 6].map(event)
    const html = render(events, [{ evt: events[0], href: '/offer-here' }])
    const listed = events.filter((e) => html.includes(`href="${eventHref(e)}"`))
    expect(html).toContain('href="/offer-here"')
    expect(html).toContain(
      interpolate(messages.vi.moreEvents, {
        count: events.length - listed.length
      })
    )
  })
})
