import { describe, expect, test } from 'bun:test'

import { lunarToSolar, solarToLunar } from '@/core/lunar/lunarCalendar'
import { getMessages, translate } from '@/lib/i18n/messages'
import { canEditCustomEvent } from '@/utils/customEventMutations'
import { computeEvents, eventHref } from '@/utils/eventHelpers'
import {
  boardText,
  burningOffering,
  burnProgress,
  ceremonyAnchor,
  ceremonyEvents,
  ceremonyViews,
  coupletText,
  directionsUrl,
  emptyHallInput,
  groupOfferings,
  HALL_LIMITS,
  hallFromRow,
  INCENSE_BURN_MS,
  incenseSticks,
  isHallEventId,
  isTetSeason,
  MAX_TABLETS,
  parseHallInput,
  sceneOccasion,
  tabletSlots,
  tabletText,
  worshippedViews,
  type HallPerson,
  type IncenseOffering
} from '@/utils/hall'

const A = '11111111-1111-4111-8111-111111111111'
const C1 = '33333333-3333-4333-8333-333333333333'
const C2 = '44444444-4444-4444-8444-444444444444'
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d)
const t = (
  key: Parameters<typeof translate>[1],
  values?: Record<string, string | number>
) => translate('vi', key, values)

const input = (patch: Record<string, unknown> = {}) => ({
  ...emptyHallInput(),
  name: 'Nhà thờ họ Vạn',
  ...patch
})
const row = (patch: Record<string, unknown> = {}) => {
  const parsed = parseHallInput(input(patch))
  if ('error' in parsed) throw new Error(parsed.error.code)
  return parsed.row
}
const refused = (patch: Record<string, unknown>) => {
  const parsed = parseHallInput(input(patch))
  return 'error' in parsed ? parsed.error.code : null
}

const founder: HallPerson = {
  id: A,
  full_name: 'Vạn Công Gốc',
  generation: 1,
  birth_year: 1902,
  birth_month: 3,
  birth_day: 15,
  death_year: 1975,
  death_month: 8,
  death_day: 22,
  death_lunar_year: 1975,
  death_lunar_month: 7,
  death_lunar_day: 16,
  is_deceased: true
}

describe('parseHallInput', () => {
  test('a hall needs a name', () => {
    expect(refused({ name: '   ' })).toBe('nameRequired')
    expect(refused({})).toBeNull()
  })

  test('tidies text and drops rows with nothing in them', () => {
    const hall = row({
      name: '  Nhà  thơ\u0300 họ ',
      hanName: '萬 族',
      introduction: ' dòng 1 \r\n dòng  2 ',
      worshipped: [
        { personId: A, name: ' Vạn Công Gốc ', title: 'Thủy tổ' },
        { personId: null, name: '', title: 'bỏ' },
        { personId: 'not-a-uuid', name: 'Bà cô tổ', title: '' }
      ],
      milestones: [{ year: '1978', title: 'Dựng', text: '' }, { year: null }]
    })
    expect(hall.name).toBe('Nhà thờ họ'.normalize('NFC'))
    expect(hall.han_name).toBe('萬族')
    expect(hall.introduction).toBe('dòng 1\ndòng 2')
    expect(hall.worshipped).toEqual([
      { personId: A, name: 'Vạn Công Gốc', title: 'Thủy tổ' },
      { personId: null, name: 'Bà cô tổ', title: '' }
    ])
    expect(hall.milestones).toEqual([{ year: 1978, title: 'Dựng', text: '' }])
  })

  test('refuses what the database would refuse', () => {
    expect(refused({ name: 'x'.repeat(HALL_LIMITS.name + 1) })).toBe('tooLong')
    expect(refused({ builtYear: 0 })).toBe('badYear')
    expect(refused({ builtYear: 'abc' })).toBe('badYear')
    expect(
      refused({
        worshipped: Array.from({ length: HALL_LIMITS.worshipped + 1 }, () => ({
          name: 'x'
        }))
      })
    ).toBe('tooMany')
  })

  test('a map link must be http(s): it becomes an href', () => {
    expect(refused({ mapUrl: 'javascript:alert(1)' })).toBe('badMapUrl')
    expect(refused({ mapUrl: 'maps.example/x' })).toBe('badMapUrl')
    expect(row({ mapUrl: 'https://maps.example/x' }).map_url).toBe(
      'https://maps.example/x'
    )
  })

  test('a couplet has two lines, a board one; Hán lines lose their spaces', () => {
    const [board, couplet, none] = [
      {
        kind: 'board',
        han: ['飲水 思源', 'thừa'],
        reading: ['Ẩm thủy tư nguyên']
      },
      { kind: 'couplet', han: [], reading: ['Vế một', 'Vế hai'] },
      { kind: 'couplet', han: ['', ''], reading: ['', ''], meaning: 'bỏ' }
    ]
    const { inscriptions } = row({ inscriptions: [board, couplet, none] })
    expect(inscriptions).toHaveLength(2)
    expect(inscriptions[0].han).toEqual(['飲水思源'])
    expect(inscriptions[1].han).toEqual(['', ''])
    expect(inscriptions[1].reading).toEqual(['Vế một', 'Vế hai'])
  })

  test('checks ceremony dates and gives each ceremony its own id', () => {
    const ceremony = (patch: Record<string, unknown>) => ({
      id: C1,
      name: 'Giỗ tổ',
      calendar: 'lunar',
      month: 7,
      day: 16,
      note: '',
      ...patch
    })
    expect(refused({ ceremonies: [ceremony({ day: 31 })] })).toBe(
      'badCeremonyDate'
    )
    expect(refused({ ceremonies: [ceremony({ month: 'x' })] })).toBe(
      'badCeremonyDate'
    )
    expect(
      refused({
        ceremonies: [ceremony({ calendar: 'solar', month: 2, day: 30 })]
      })
    ).toBe('badCeremonyDate')
    expect(refused({ ceremonies: [ceremony({ day: 30 })] })).toBeNull()

    const { ceremonies } = row({
      ceremonies: [
        ceremony({}),
        ceremony({ name: 'Chạp họ' }),
        ceremony({ id: 'x' })
      ]
    })
    expect(ceremonies[0].id).toBe(C1)
    expect(new Set(ceremonies.map((c) => c.id)).size).toBe(3)
  })

  test('a saved row reads back as the same hall', () => {
    const saved = row({
      formalName: 'Vạn tộc từ đường',
      kind: 'branch',
      builtYear: 1978,
      headPersonId: A,
      incenseEnabled: false,
      ceremonies: [
        {
          id: C1,
          name: 'Giỗ tổ',
          calendar: 'lunar',
          month: 7,
          day: 16,
          note: ''
        }
      ]
    })
    const hall = hallFromRow({ id: C2, ...saved })
    expect(hall).toMatchObject({
      id: C2,
      formalName: 'Vạn tộc từ đường',
      kind: 'branch',
      builtYear: 1978,
      headPersonId: A,
      incenseEnabled: false
    })
    expect(row({ ...hall })).toEqual(saved)
  })

  test('a row edited by hand reads as far as it can', () => {
    const hall = hallFromRow({
      id: C2,
      name: 'Nhà thờ',
      kind: 'palace',
      map_url: 'javascript:alert(1)',
      worshipped: 'oops',
      ceremonies: [{ name: 'Lễ', calendar: 'lunar', month: 99, day: 1 }]
    })
    expect(hall.kind).toBe('main')
    expect(hall.mapUrl).toBe('')
    expect(hall.worshipped).toEqual([])
    expect(hall.ceremonies).toEqual([])
  })

  test('directions use the saved link, else search the address', () => {
    expect(directionsUrl({ mapUrl: 'https://m.example', address: 'x' })).toBe(
      'https://m.example'
    )
    expect(directionsUrl({ mapUrl: '', address: 'Hà Đông, Hà Nội' })).toContain(
      encodeURIComponent('Hà Đông, Hà Nội')
    )
    expect(directionsUrl({ mapUrl: '', address: '' })).toBe('')
  })
})

describe('ceremonies as events', () => {
  const hall = {
    name: 'Nhà thờ họ Vạn',
    ceremonies: [
      {
        id: C1,
        name: 'Giỗ tổ',
        calendar: 'lunar' as const,
        month: 7,
        day: 16,
        note: 'Đọc văn tế'
      },
      {
        id: C2,
        name: 'Họp họ',
        calendar: 'solar' as const,
        month: 1,
        day: 1,
        note: ''
      }
    ]
  }

  test('the anchor is a past day with the same lunar or solar day', () => {
    for (const [month, d] of [
      [7, 16],
      [12, 30],
      [1, 1]
    ] as const) {
      const anchor = ceremonyAnchor({ calendar: 'lunar', month, day: d })!
      const [y, m, dd] = anchor.split('-').map(Number)
      expect(solarToLunar(y, m, dd)).toMatchObject({
        month,
        day: d,
        leap: false
      })
    }
    expect(ceremonyAnchor({ calendar: 'solar', month: 2, day: 29 })).toBe(
      '2000-02-29'
    )
  })

  test('a lunar ceremony falls on its lunar day every year', () => {
    const events = ceremonyEvents([hall])
    expect(events.map((e) => e.recurrence)).toEqual([
      'yearly_lunar',
      'yearly_solar'
    ])
    expect(events[0].location).toBe(hall.name)

    for (const year of [2026, 2027, 2031]) {
      const solar = lunarToSolar(year, 7, 16)!
      const on = day(solar.year, solar.month, solar.day)
      const todays = computeEvents([], events, on).filter(
        (e) => e.daysUntil === 0
      )
      expect(todays.map((e) => e.personName)).toEqual(['Giỗ tổ'])
    }
  })

  test('they are read-only on the events page and link to the hall', () => {
    const [event] = ceremonyEvents([hall])
    expect(isHallEventId(event.id)).toBe(true)
    expect(isHallEventId(C1)).toBe(false)
    expect(canEditCustomEvent(event, 'someone', true)).toBe(false)
    expect(
      canEditCustomEvent({ id: C1, created_by: null }, 'someone', true)
    ).toBe(true)
    expect(eventHref({ type: 'custom_event', personId: event.id })).toBe(
      '/dashboard/hall'
    )
    expect(eventHref({ type: 'custom_event', personId: C1 })).toBe(
      '/dashboard/events'
    )
  })

  test('the hall lists them soonest first with their next date', () => {
    const today = day(2026, 12, 24)
    const views = ceremonyViews(hall, today)
    expect(views.map((v) => v.ceremony.name)).toEqual(['Họp họ', 'Giỗ tổ'])
    expect(views[0].next).toEqual(day(2027, 1, 1))
    expect(views[0].daysUntil).toBe(8)
    expect(views[1].lunar).toMatchObject({ day: 16, month: 7 })
  })
})

describe('the scene', () => {
  test('tablets: the first in the middle, then left and right, five at most', () => {
    expect(tabletSlots(0)).toEqual([])
    expect(tabletSlots(1).map((s) => s.x)).toEqual([500])
    const three = tabletSlots(3)
    expect(three[1].x).toBeLessThan(500)
    expect(three[2].x).toBe(1000 - three[1].x)
    const many = tabletSlots(12)
    expect(many).toHaveLength(MAX_TABLETS)
    // No two tablets overlap, and all stay inside the shrine.
    const sorted = [...many].sort((a, b) => a.x - b.x)
    for (let i = 1; i < sorted.length; i++)
      expect(sorted[i].x - sorted[i].width / 2).toBeGreaterThan(
        sorted[i - 1].x + sorted[i - 1].width / 2
      )
    expect(sorted[0].x - sorted[0].width / 2).toBeGreaterThanOrEqual(334)
  })

  test('a name is stacked a word a line and fits its tablet', () => {
    const [slot] = tabletSlots(1)
    expect(tabletText('Vạn Công Gốc', slot).lines).toEqual([
      'Vạn',
      'Công',
      'Gốc'
    ])
    const long = tabletText('Công Tằng Tôn Nữ Thị Minh Nguyệt', slot)
    expect(long.lines).toHaveLength(5)
    expect(long.lines.length * long.step).toBeLessThanOrEqual(slot.height - 40)
  })

  test('boards and couplets use Hán characters, else the Vietnamese words', () => {
    const han = { han: ['飲水思源'], reading: ['Ẩm thủy tư nguyên'] }
    expect(boardText(han)).toMatchObject({
      han: true,
      glyphs: ['飲', '水', '思', '源']
    })
    const viet = boardText({ han: [''], reading: ['Ẩm thủy tư nguyên'] })!
    expect(viet).toMatchObject({
      han: false,
      glyphs: ['Ẩm', 'thủy', 'tư', 'nguyên']
    })
    expect(boardText({ han: [''], reading: [''] })).toBeNull()
    expect(boardText(undefined)).toBeNull()

    const couplet = {
      han: ['木出千枝由有本', ''],
      reading: [
        'Mộc xuất thiên chi do hữu bản',
        'Nước chảy muôn dòng phát tại nguồn'
      ]
    }
    const first = coupletText(couplet, 0)!
    expect(first.han).toBe(true)
    expect(first.glyphs).toHaveLength(7)
    const second = coupletText(couplet, 1)!
    expect(second.han).toBe(false)
    expect(second.glyphs).toHaveLength(7)
    // Any length still fits the column.
    for (const text of [
      first,
      second,
      coupletText({ han: [], reading: ['a '.repeat(30)] }, 0)!
    ])
      expect(text.glyphs.length * text.step).toBeLessThanOrEqual(316 + 0.001)
  })

  test('sticks burn from the top down to the red foot', () => {
    const fresh = incenseSticks(0)
    const half = incenseSticks(0.5)
    const done = incenseSticks(1)
    expect(fresh).toHaveLength(3)
    fresh.forEach((stick, i) => {
      expect(half[i].tip[1]).toBeGreaterThan(stick.tip[1])
      expect(done[i].tip).toEqual(stick.foot)
      expect(stick.foot[1]).toBeLessThan(stick.base[1])
    })
    expect(incenseSticks(7)).toEqual(done)
  })

  test('Tết runs from 23 Chạp to the 15th of Giêng', () => {
    const lunarDay = (year: number, month: number, d: number) => {
      const s = lunarToSolar(year, month, d)!
      return day(s.year, s.month, s.day)
    }
    expect(isTetSeason(lunarDay(2026, 12, 23))).toBe(true)
    expect(isTetSeason(lunarDay(2027, 1, 15))).toBe(true)
    expect(isTetSeason(lunarDay(2026, 12, 22))).toBe(false)
    expect(isTetSeason(lunarDay(2027, 1, 16))).toBe(false)
  })

  test('today at the hall: its ceremonies and the anniversaries given', () => {
    const hall = {
      name: 'Nhà thờ',
      ceremonies: [
        {
          id: C1,
          name: 'Giỗ tổ',
          calendar: 'lunar' as const,
          month: 7,
          day: 16,
          note: ''
        }
      ]
    }
    const s = lunarToSolar(2027, 7, 16)!
    const on = sceneOccasion(hall, [founder], day(s.year, s.month, s.day))
    expect(on.ceremonies).toEqual(['Giỗ tổ'])
    expect(on.anniversaries).toEqual([{ personId: A, name: founder.full_name }])
    const off = sceneOccasion(hall, [founder], day(s.year, s.month, s.day + 1))
    expect(off.ceremonies).toEqual([])
    expect(off.anniversaries).toEqual([])
  })

  test('the worshipped follow the tree; a deleted member keeps the stored name', () => {
    const views = worshippedViews(
      [
        { personId: A, name: 'Tên cũ', title: 'Thủy tổ' },
        { personId: C1, name: 'Người đã xoá', title: '' },
        { personId: null, name: 'Bà cô tổ', title: '' }
      ],
      new Map([[A, founder]]),
      day(2026, 12, 24),
      t
    )
    expect(views[0]).toMatchObject({
      name: founder.full_name,
      personId: A,
      generation: 1
    })
    expect(views[0].details).toContain('1902–1975')
    expect(views[0].anniversary).toContain('16/07')
    expect(views[1]).toMatchObject({ name: 'Người đã xoá', personId: null })
    expect(views[2]).toMatchObject({
      personId: null,
      anniversary: null,
      details: ''
    })
  })
})

describe('incense', () => {
  const lit = Date.parse('2026-12-24T03:00:00Z')
  const offering = (
    id: string,
    minutesAfter: number,
    patch: Partial<IncenseOffering> = {}
  ): IncenseOffering => ({
    id,
    userId: 'u1',
    offeredBy: 'Vạn Trí Minh',
    occasion: '',
    litAt: new Date(lit + minutesAfter * 60_000).toISOString(),
    ...patch
  })

  test('burns for the burn time, then is out', () => {
    const at = new Date(lit).toISOString()
    expect(burnProgress(at, lit)).toBe(0)
    expect(burnProgress(at, lit + INCENSE_BURN_MS / 2)).toBe(0.5)
    expect(burnProgress(at, lit + INCENSE_BURN_MS)).toBe(1)
    expect(burnProgress(at, lit - 5000)).toBe(0)
    expect(burnProgress(null, lit)).toBe(1)
    expect(burnProgress('not a time', lit)).toBe(1)
  })

  test('the bowl shows the latest stick still burning', () => {
    const now = lit + INCENSE_BURN_MS + 10 * 60_000
    const all = [offering('a', 0), offering('b', 30), offering('c', 20)]
    expect(burningOffering(all, now)?.id).toBe('b')
    expect(burningOffering(all, now + INCENSE_BURN_MS)).toBeNull()
    expect(burningOffering([], now)).toBeNull()
  })

  test('the offering book: a day per entry in Vietnam time, each name once', () => {
    const days = groupOfferings([
      offering('a', 0, { occasion: 'Giỗ tổ' }),
      offering('b', 5),
      offering('c', 10, { offeredBy: 'Vạn Thị Lan', occasion: 'Giỗ tổ' }),
      // 17:30 UTC is already the next day in Vietnam (UTC+7).
      offering('d', 14 * 60 + 30, { offeredBy: 'Vạn Công Trí' })
    ])
    expect(days).toEqual([
      { day: '2026-12-25', occasions: [], names: ['Vạn Công Trí'] },
      {
        day: '2026-12-24',
        occasions: ['Giỗ tổ'],
        names: ['Vạn Trí Minh', 'Vạn Thị Lan']
      }
    ])
  })
})

test('every hall text exists in both languages', () => {
  const vi = getMessages('vi')
  const en = getMessages('en')
  for (const key of Object.keys(vi).filter((k) => k.startsWith('hall')))
    expect(en[key as keyof typeof en], key).toBeTruthy()
})
