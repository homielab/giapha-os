import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import CalendarExportMenu from '@/components/events/CalendarExportMenu'
import EventsList from '@/components/events/EventsList'
import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import { ConnectorProvider } from '@/lib/data/ConnectorProvider'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'
import { vnToday } from '@/utils/dateHelpers'
import { ICS_REMIND_CHOICES } from '@/utils/icsExport'

const vi = (key: keyof typeof messages.vi, values?: Record<string, string>) =>
  interpolate(messages.vi[key], values)

/** A calendar day `days` after today, so the list never depends on the date. */
function inDays(days: number) {
  const date = vnToday()
  date.setDate(date.getDate() + days)
  return date
}

const noDates = {
  birth_year: null,
  birth_month: null,
  birth_day: null,
  death_year: null,
  death_month: null,
  death_day: null,
  death_lunar_year: null,
  death_lunar_month: null,
  death_lunar_day: null,
  is_deceased: false
}

const birthday = inDays(10)
const death = inDays(20)
const persons = [
  {
    ...noDates,
    id: 'p1',
    full_name: 'Vạn Thị Sinh',
    birth_year: 1990,
    birth_month: birthday.getMonth() + 1,
    birth_day: birthday.getDate()
  },
  {
    ...noDates,
    id: 'p2',
    full_name: 'Vạn Văn Giỗ',
    is_deceased: true,
    death_year: death.getFullYear() - 5,
    death_month: death.getMonth() + 1,
    death_day: death.getDate()
  }
]

let db: TestConnector
beforeEach(async () => {
  db = await openSqlite()
})
afterEach(() => db.close())

function render(node: React.ReactNode) {
  return renderToStaticMarkup(
    <ConnectorProvider connector={db}>
      <I18nContext.Provider
        value={{
          locale: 'vi',
          messages: messages.vi,
          setLocale: () => {},
          t: (key, values) => interpolate(messages.vi[key], values)
        }}>
        {node}
      </I18nContext.Provider>
    </ConnectorProvider>
  )
}

describe('EventsList', () => {
  test('lists birthdays and death anniversaries under month headings', () => {
    const html = render(<EventsList persons={persons} />)
    expect(html).toContain('<h2')
    expect(html).toContain(vi('eventBirthdayTitle', { name: 'Vạn Thị Sinh' }))
    expect(html).toContain(vi('eventDeathTitle', { name: 'Vạn Văn Giỗ' }))
  })

  test('the shared read-only account is not offered to add an event', () => {
    const html = render(<EventsList persons={persons} canAdd={false} />)
    expect(html).not.toContain(vi('addEvent'))
    expect(html).toContain(vi('addToCalendar'))
  })

  test('the top keeps two buttons; the reminder choice waits in the menu', () => {
    const html = render(<EventsList persons={persons} />)
    expect(html).toContain(vi('addEvent'))
    expect(html).toContain(vi('addToCalendar'))
    expect(html).not.toContain(vi('icsRemindLabel'))
    expect(html).not.toContain('<select')
  })
})

describe('CalendarExportMenu', () => {
  test('open, it offers every reminder choice and the download', () => {
    const html = render(
      <CalendarExportMenu persons={persons} customEvents={[]} defaultOpen />
    )
    expect(html).toContain(vi('icsRemindLabel'))
    expect(html).toContain(vi('downloadCalendarFile'))
    expect(html.match(/<option/g)).toHaveLength(ICS_REMIND_CHOICES.length)
  })
})
