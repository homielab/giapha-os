import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import {
  ConnectorError,
  eq,
  INCENSE_DISABLED,
  INCENSE_STILL_BURNING,
  type Gateway
} from '@/connectors'
import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import { hallsRepository, personsRepository } from '@/repositories'
import {
  INCENSE_BURN_MS,
  MAX_OFFERED_BY,
  MAX_PRAYER,
  OFFERING_BOOK_SIZE,
  type HallInput,
  type MeritEntryInput
} from '@/utils/hall'

import {
  deleteHall,
  deleteMeritEntry,
  loadCeremonyEvents,
  loadHallForEdit,
  loadHallPage,
  loadHallPersons,
  loadHalls,
  loadMeritBook,
  loadMyPrayers,
  loadOfferings,
  offerIncense,
  reorderHalls,
  saveHall,
  saveMeritEntry,
  type OfferIncenseInput
} from '.'

const USER = '77777777-7777-4777-8777-777777777777'
const OTHER = '88888888-8888-4888-8888-888888888888'

let db: TestConnector
let logged: typeof console.error
const halls = () => hallsRepository(db.gateway)

async function hall(row: Record<string, unknown> = {}) {
  return (await halls().create({ name: 'Nhà thờ họ Vạn', ...row }))!
}

/** The member's prayers with the offerings a hall's page shows. */
const shownPrayers = async (hallId: string) =>
  loadMyPrayers(
    db.gateway,
    (await loadOfferings(db.gateway, hallId)).map((offering) => offering.id)
  )

const offer = (
  hallId: string,
  more: Partial<OfferIncenseInput> = {},
  gateway: Gateway = db.gateway
) =>
  offerIncense(gateway, {
    hallId,
    userId: USER,
    name: 'Vạn Trí Minh',
    prayer: '',
    occasion: () => '',
    ...more
  })

/** The gateway whose new offerings the database turns down with `rule`. */
const turningDown = (rule: string, before?: () => Promise<unknown>) =>
  new Proxy(db.gateway, {
    get(target, operation: keyof Gateway) {
      if (operation !== 'insert') return target[operation]
      return async (table: string, ...rest: unknown[]) => {
        if (table !== 'hall_incense_offerings')
          return (target.insert as (...args: unknown[]) => unknown)(
            table,
            ...rest
          )
        await before?.()
        throw new ConnectorError('rule', 'refused', { rule })
      }
    }
  }) as Gateway

/** The test connector with every call of its gateway ending in `verdict`. */
const broken = (verdict: 'fail' | 'refuse') => ({
  ...db,
  gateway: intercept(db.gateway, () => verdict)
})

beforeEach(async () => {
  db = await openSqlite()
  logged = console.error
  console.error = () => {}
})
afterEach(() => {
  console.error = logged
  db.close()
})

describe('loading the halls', () => {
  test('lists the halls, with their ceremonies as events', async () => {
    await hall({
      ceremonies: [{ name: 'Giỗ tổ', month: 3, day: 10, lunar: true }]
    })
    const loaded = await loadHalls(db.gateway)
    expect(loaded.status).toBe('ok')
    expect(loaded.halls.map((h) => h.name)).toEqual(['Nhà thờ họ Vạn'])
    expect(await loadCeremonyEvents(db.gateway)).toHaveLength(
      loaded.halls[0].ceremonies.length
    )
  })

  test('halls that cannot be read are none, and say why', async () => {
    expect(await loadHalls(intercept(db.gateway, () => 'fail'))).toEqual({
      halls: [],
      status: 'error'
    })
    const older = new Proxy(db.gateway, {
      get: () => async () => {
        throw new ConnectorError('missing_table', 'ancestral_halls')
      }
    }) as Gateway
    expect(await loadHalls(older)).toEqual({ halls: [], status: 'missing' })
  })

  test('only the members a hall points at that still exist are loaded', async () => {
    const persons = personsRepository(db.gateway)
    const head = (await persons.create({
      full_name: 'Trưởng',
      gender: 'male'
    }))!
    await persons.create({ full_name: 'Khác', gender: 'male' })
    const gone = crypto.randomUUID()
    const found = await loadHallPersons(db.gateway, {
      headPersonId: head.id,
      keeperPersonId: gone,
      worshipped: []
    })
    expect([...found.keys()]).toEqual([head.id])
    expect(found.get(head.id)?.full_name).toBe('Trưởng')
    expect(
      await loadHallPersons(
        intercept(db.gateway, () => 'fail'),
        { headPersonId: head.id, keeperPersonId: null, worshipped: [] }
      )
    ).toEqual(new Map())
  })
})

describe('offering incense', () => {
  test('records the offering in the name given, with the occasion and the prayer apart', async () => {
    const id = await hall()
    const result = await offer(id, {
      prayer: 'Cầu cho cả nhà bình an',
      occasion: (h) => `Lễ tại ${h.name}`
    })
    expect(result.status).toBe('offered')
    const book = await loadOfferings(db.gateway, id)
    expect(book).toHaveLength(1)
    expect(book[0]).toMatchObject({
      userId: USER,
      offeredBy: 'Vạn Trí Minh',
      occasion: 'Lễ tại Nhà thờ họ Vạn'
    })
    expect('offering' in result && result.offering).toEqual(book[0])
    expect(await loadMyPrayers(db.gateway, [book[0].id])).toEqual(
      new Map([[book[0].id, 'Cầu cho cả nhà bình an']])
    )
  })

  test('no prayer is stored when none is said', async () => {
    const id = await hall()
    await offer(id)
    expect(await shownPrayers(id)).toEqual(new Map())
  })

  test('the occasion is told about the member the visitor came for', async () => {
    const persons = personsRepository(db.gateway)
    const head = (await persons.create({
      full_name: 'Trưởng',
      gender: 'male'
    }))!
    const late = (await persons.create({ full_name: 'Cụ Tổ', gender: 'male' }))!
    const id = await hall({ head_person_id: head.id })
    let seen: string[] = []
    await offer(id, {
      forPersonId: late.id,
      occasion: (_hall, people) => {
        seen = people.map((p) => p.full_name).sort()
        return ''
      }
    })
    expect(seen).toEqual(['Cụ Tổ', 'Trưởng'])
  })

  test('incense still burning is kept: no second offering within the hour', async () => {
    const id = await hall()
    const first = await offer(id)
    const again = await offer(id, { prayer: 'x' })
    expect(again.status).toBe('burning')
    expect(again).toMatchObject({
      offering: 'offering' in first ? first.offering : null
    })
    expect(await loadOfferings(db.gateway, id)).toHaveLength(1)
    expect(await shownPrayers(id)).toEqual(new Map())
  })

  test('another member, or the same one after the incense burnt out, offers anew', async () => {
    const id = await hall()
    await offer(id)
    expect((await offer(id, { userId: OTHER })).status).toBe('offered')
    // The database goes by its own clock: the first offering is moved into the past.
    const lit = new Date(Date.now() - INCENSE_BURN_MS - 60_000).toISOString()
    await db.gateway.update('hall_incense_offerings', { lit_at: lit }, [
      eq('hall_id', id),
      eq('user_id', USER)
    ])
    expect((await offer(id)).status).toBe('offered')
    expect(await loadOfferings(db.gateway, id)).toHaveLength(3)
  })

  test('no offering when the family turned incense off, or the hall is unknown', async () => {
    const id = await hall({ incense_enabled: false })
    expect(await offer(id)).toEqual({ status: 'disabled' })
    expect(await offer(crypto.randomUUID())).toEqual({ status: 'failed' })
    expect(await loadOfferings(db.gateway, id)).toEqual([])
  })

  test('a prayer that cannot be saved does not undo the offering', async () => {
    const id = await hall()
    const result = await offer(
      id,
      { prayer: 'x' },
      intercept(db.gateway, (_operation, table) =>
        table === 'hall_incense_prayers' ? 'fail' : undefined
      )
    )
    expect(result.status).toBe('offered')
    expect(await loadOfferings(db.gateway, id)).toHaveLength(1)
  })

  test('an offering that cannot be stored fails', async () => {
    const id = await hall()
    for (const verdict of ['fail', 'refuse'] as const)
      expect(
        await offer(
          id,
          {},
          intercept(db.gateway, (operation, table) =>
            operation === 'insert' && table === 'hall_incense_offerings'
              ? verdict
              : undefined
          )
        )
      ).toEqual({ status: 'failed' })
  })

  test('the database turning an offering down is answered like the app does', async () => {
    const id = await hall()
    expect(await offer(id, {}, turningDown(INCENSE_DISABLED))).toEqual({
      status: 'disabled'
    })
    // Another request of the same member got there first.
    const racing = turningDown(INCENSE_STILL_BURNING, () =>
      halls().createOffering({
        hall_id: id,
        user_id: USER,
        offered_by: 'Minh',
        occasion: ''
      })
    )
    const result = await offer(id, {}, racing)
    expect(result.status).toBe('burning')
    expect(await loadOfferings(db.gateway, id)).toHaveLength(1)
  })
})

describe('offering incense: what is asked first', () => {
  test('a name is needed, and nothing is written without one', async () => {
    const id = await hall()
    expect(await offer(id, { name: '  ' })).toEqual({ status: 'name_required' })
    expect(await loadOfferings(db.gateway, id)).toEqual([])
  })

  test('a name or prayer that is too long is turned down with its limit', async () => {
    const id = await hall()
    expect(await offer(id, { name: 'a'.repeat(MAX_OFFERED_BY + 1) })).toEqual({
      status: 'too_long',
      max: MAX_OFFERED_BY
    })
    expect(await offer(id, { prayer: 'a'.repeat(MAX_PRAYER + 1) })).toEqual({
      status: 'too_long',
      max: MAX_PRAYER
    })
    expect(await loadOfferings(db.gateway, id)).toEqual([])
  })

  test('the name is stored tidied, and no one offers without an account', async () => {
    const id = await hall()
    await offer(id, { name: ' Vạn  Trí Minh ' })
    expect((await loadOfferings(db.gateway, id))[0].offeredBy).toBe(
      'Vạn Trí Minh'
    )
    expect(await offer(id, { userId: '' })).toEqual({ status: 'failed' })
    expect(await offer('not-an-id')).toEqual({ status: 'failed' })
  })
})

describe('saving the hall', () => {
  const input = { name: 'Nhà thờ họ Vạn' } as HallInput

  test('a new hall is created, an existing one saved by its id', async () => {
    const created = await saveHall(db.gateway, input)
    expect(created.status).toBe('saved')
    const id = 'id' in created ? created.id : ''
    expect(
      await saveHall(db.gateway, { ...input, id, name: 'Từ đường' })
    ).toEqual({ status: 'saved', id })
    expect((await loadHalls(db.gateway)).halls.map((h) => h.name)).toEqual([
      'Từ đường'
    ])
  })

  test('a hall that cannot be stored writes nothing and says what is wrong', async () => {
    expect(await saveHall(db.gateway, { ...input, name: ' ' })).toEqual({
      status: 'invalid',
      error: { code: 'nameRequired' }
    })
    expect((await loadHalls(db.gateway)).halls).toEqual([])
  })

  test('a write that changes no row, is turned down or fails is refused', async () => {
    expect(
      await saveHall(db.gateway, { ...input, id: crypto.randomUUID() })
    ).toEqual({ status: 'refused' })
    for (const verdict of ['fail', 'refuse'] as const)
      expect(
        await saveHall(
          intercept(db.gateway, () => verdict),
          input
        )
      ).toEqual({ status: 'refused' })
    const older = new Proxy(db.gateway, {
      get: () => async () => {
        throw new ConnectorError('missing_table', 'ancestral_halls')
      }
    }) as Gateway
    expect(await saveHall(older, input)).toEqual({ status: 'missing' })
  })
})

describe('the hall screen', () => {
  test('no hall yet: an empty screen that says the read worked', async () => {
    const page = await loadHallPage(db)
    expect(page).toMatchObject({ hall: null, status: 'ok', offerings: [] })
    expect(await loadHallPage(broken('fail'))).toMatchObject({
      hall: null,
      status: 'error'
    })
  })

  test('the hall comes with its members, offerings, own prayers and photos', async () => {
    const persons = personsRepository(db.gateway)
    const head = (await persons.create({
      full_name: 'Trưởng',
      gender: 'male'
    }))!
    const late = (await persons.create({ full_name: 'Cụ Tổ', gender: 'male' }))!
    const id = await hall({ head_person_id: head.id })
    await offer(id, { prayer: 'Bình an' })
    await db.gateway.insert('gallery_items', [
      { title: 'Cổng', image_url: 'gate.jpg', hall_id: id },
      { title: 'Khác', image_url: 'other.jpg' }
    ])
    db.stored.set('gallery/gate.jpg', new Blob(['x']))

    const before = Date.now()
    const page = await loadHallPage(db, late.id)
    expect(page.hall?.id).toBe(id)
    expect([...page.persons.keys()]).toEqual([head.id])
    expect(page.offerings).toHaveLength(1)
    expect([...page.prayers.values()]).toEqual(['Bình an'])
    expect(page.photos.map((photo) => photo.title)).toEqual(['Cổng'])
    expect(page.visited?.full_name).toBe('Cụ Tổ')
    expect(page.loadedAt).toBeGreaterThanOrEqual(before)

    expect((await loadHallPage(db, 'not-an-id')).visited).toBeNull()
    expect((await loadHallPage(db, crypto.randomUUID())).visited).toBeNull()
  })

  test('the form opens with the hall as stored, or an empty one', async () => {
    await personsRepository(db.gateway).create({
      full_name: 'Trưởng',
      gender: 'male'
    })
    const empty = await loadHallForEdit(db.gateway)
    expect(empty).toMatchObject({ status: 'ok', isNew: true })
    expect('persons' in empty && empty.persons.map((p) => p.full_name)).toEqual(
      ['Trưởng']
    )
    const id = await hall()
    expect(await loadHallForEdit(db.gateway)).toMatchObject({
      status: 'ok',
      isNew: false,
      hall: { id, name: 'Nhà thờ họ Vạn' }
    })
    expect(
      await loadHallForEdit(
        intercept(db.gateway, (_operation, table) =>
          table === 'ancestral_halls' ? 'fail' : undefined
        )
      )
    ).toEqual({ status: 'error' })
  })

  test('the form’s pickers read a member’s photo only when asked for it', async () => {
    await db.gateway.insert('persons', [
      { full_name: 'Trưởng', gender: 'male', avatar_url: 'p1_truong.jpg' }
    ])
    const plain = await loadHallForEdit(db.gateway)
    const shown = await loadHallForEdit(db.gateway, { photos: true })
    if (!('persons' in plain) || !('persons' in shown))
      throw new Error('the form did not open')
    expect(plain.persons[0]).not.toHaveProperty('avatar_url')
    expect(plain.persons[0]).not.toHaveProperty('updated_at')
    expect(shown.persons[0].avatar_url).toBe('p1_truong.jpg')
    expect(shown.persons[0].updated_at).toBeTruthy()
  })
})

describe('several halls', () => {
  const names = async () =>
    (await loadHalls(db.gateway)).halls.map((h) => h.name)
  const add = async (name: string) => {
    const saved = await saveHall(db.gateway, { name } as HallInput)
    return 'id' in saved ? saved.id : ''
  }

  test('a new hall comes last; the order is the one given', async () => {
    const main = await add('Đại tôn')
    const branch = await add('Chi hai')
    const shrine = await add('Từ đường')
    expect(await names()).toEqual(['Đại tôn', 'Chi hai', 'Từ đường'])

    expect(await reorderHalls(db.gateway, [shrine, main, branch])).toEqual({
      saved: true
    })
    expect(await names()).toEqual(['Từ đường', 'Đại tôn', 'Chi hai'])
    // Saving a hall keeps its place; one added later still comes last.
    await saveHall(db.gateway, {
      id: shrine,
      name: 'Từ đường mới'
    } as HallInput)
    await add('Chi ba')
    expect(await names()).toEqual([
      'Từ đường mới',
      'Đại tôn',
      'Chi hai',
      'Chi ba'
    ])
  })

  test('an order that names a hall twice, no hall or one that is gone is not saved', async () => {
    const main = await add('Đại tôn')
    const branch = await add('Chi hai')
    const refused = (ids: string[], gateway = db.gateway) =>
      reorderHalls(gateway, ids).then((result) => result.saved)
    expect(await refused([branch, branch])).toBe(false)
    expect(await refused(['x', main])).toBe(false)
    expect(await refused([branch, crypto.randomUUID(), main])).toBe(false)
    expect(
      await reorderHalls(
        intercept(db.gateway, () => 'fail'),
        [branch, main]
      )
    ).toEqual({ saved: false, stored: null })
  })

  test.each(['fail', 'refuse'] as const)(
    'a reorder that stops half-way (%s) answers with the order the database holds',
    async (verdict) => {
      const main = await add('Đại tôn')
      const branch = await add('Chi hai')
      const shrine = await add('Từ đường')
      // The first hall is written, the second is not.
      let writes = 0
      const gateway = intercept(db.gateway, (operation) =>
        operation === 'update' && ++writes === 2 ? verdict : undefined
      )
      const result = await reorderHalls(gateway, [shrine, branch, main])
      const stored = (await halls().list()).map(({ id, name }) => ({
        id,
        name
      }))
      expect(result).toEqual({ saved: false, stored })
      // The first hall was moved, the others were not.
      const place = new Map(
        (await halls().list()).map((hall) => [hall.id, hall.sort_order])
      )
      expect(place.get(shrine)).toBe(0)
      expect(place.get(branch)).toBe(1)
      expect(place.get(main)).toBe(0)
    }
  )

  test('prayers said at one hall never hide those said at another', async () => {
    const busy = await add('Đại tôn')
    const quiet = await add('Chi hai')
    // More prayers at the busy hall than a page loads offerings (each by another account:
    // one account's incense burns for an hour).
    const offerings = await db.gateway.insert(
      'hall_incense_offerings',
      Array.from({ length: OFFERING_BOOK_SIZE + 20 }, () => ({
        hall_id: busy,
        user_id: crypto.randomUUID(),
        offered_by: 'Vạn Trí Minh',
        occasion: ''
      })),
      { returning: ['id', 'user_id'] }
    )
    await db.gateway.insert(
      'hall_incense_prayers',
      offerings.map((offering) => ({
        offering_id: offering.id,
        user_id: offering.user_id,
        prayer: 'busy'
      }))
    )
    await offer(quiet, { prayer: 'Bình an' })

    const quietPage = await loadHallPage(db, null, quiet)
    expect([...quietPage.prayers.values()]).toEqual(['Bình an'])
    // Every offering the busy hall's page shows has its prayer.
    const busyPage = await loadHallPage(db, null, busy)
    expect(busyPage.offerings.length).toBeGreaterThan(0)
    expect(
      busyPage.offerings.every((offering) => busyPage.prayers.has(offering.id))
    ).toBe(true)
  })

  test('each hall opens by its id with its own offerings and photos; no id or a hall that is gone opens the first', async () => {
    const main = await add('Đại tôn')
    const branch = await add('Chi hai')
    await offer(branch)
    await db.gateway.insert('gallery_items', [
      { title: 'Cổng chi', image_url: 'branch.jpg', hall_id: branch },
      { title: 'Cổng đại tôn', image_url: 'main.jpg', hall_id: main }
    ])
    db.stored.set('gallery/branch.jpg', new Blob(['x']))
    db.stored.set('gallery/main.jpg', new Blob(['x']))

    const first = await loadHallPage(db)
    expect(first.hall?.id).toBe(main)
    expect(first.halls).toEqual([
      { id: main, name: 'Đại tôn' },
      { id: branch, name: 'Chi hai' }
    ])
    expect(first.offerings).toEqual([])
    expect(first.photos.map((photo) => photo.title)).toEqual(['Cổng đại tôn'])

    const second = await loadHallPage(db, null, branch)
    expect(second.hall?.id).toBe(branch)
    expect(second.offerings).toHaveLength(1)
    expect(second.photos.map((photo) => photo.title)).toEqual(['Cổng chi'])

    expect((await loadHallPage(db, null, crypto.randomUUID())).hall?.id).toBe(
      main
    )
  })

  test('the form opens the hall asked for, an empty one to add, or says the hall is gone', async () => {
    const main = await add('Đại tôn')
    const branch = await add('Chi hai')
    expect(await loadHallForEdit(db.gateway, { id: branch })).toMatchObject({
      status: 'ok',
      isNew: false,
      hall: { id: branch },
      halls: [{ id: main }, { id: branch }]
    })
    const added = await loadHallForEdit(db.gateway, { isNew: true })
    expect(added).toMatchObject({ status: 'ok', isNew: true })
    expect('hall' in added && added.hall.id).toBeUndefined()
    expect(
      await loadHallForEdit(db.gateway, { id: crypto.randomUUID() })
    ).toEqual({ status: 'gone' })
  })
})

describe('deleting a hall', () => {
  test('its offerings and prayers go, its photos stay unmarked, other halls are untouched', async () => {
    const main = await hall()
    const branch = await hall({ name: 'Chi hai', sort_order: 1 })
    await offer(main, { prayer: 'Bình an' })
    await offer(branch, { prayer: 'Mạnh khoẻ' })
    await db.gateway.insert('gallery_items', [
      { title: 'Cổng', image_url: 'gate.jpg', hall_id: main },
      { title: 'Cổng chi', image_url: 'branch.jpg', hall_id: branch }
    ])

    expect(await deleteHall(db.gateway, main)).toBe('deleted')

    expect((await loadHalls(db.gateway)).halls.map((h) => h.id)).toEqual([
      branch
    ])
    const offerings = await db.gateway.select('hall_incense_offerings', {})
    expect(offerings.map((row) => row.hall_id)).toEqual([branch])
    const prayers = await db.gateway.select('hall_incense_prayers', {})
    expect(prayers.map((row) => row.prayer)).toEqual(['Mạnh khoẻ'])
    const photos = await db.gateway.select('gallery_items', {
      orderBy: [{ column: 'title' }]
    })
    expect(photos.map((row) => [row.title, row.hall_id])).toEqual([
      ['Cổng', null],
      ['Cổng chi', branch]
    ])
  })

  test('the last hall deleted leaves the empty screen', async () => {
    const only = await hall()
    expect(await deleteHall(db.gateway, only)).toBe('deleted')
    expect(await loadHallPage(db)).toMatchObject({
      hall: null,
      halls: [],
      status: 'ok'
    })
  })

  test('a hall that is gone, a delete turned down or failing is refused', async () => {
    const id = await hall()
    expect(await deleteHall(db.gateway, crypto.randomUUID())).toBe('refused')
    expect(await deleteHall(db.gateway, 'not-an-id')).toBe('refused')
    for (const verdict of ['fail', 'refuse'] as const)
      expect(
        await deleteHall(
          intercept(db.gateway, () => verdict),
          id
        )
      ).toBe('refused')
    const older = new Proxy(db.gateway, {
      get: () => async () => {
        throw new ConnectorError('missing_table', 'ancestral_halls')
      }
    }) as Gateway
    expect(await deleteHall(older, id)).toBe('missing')
    expect((await loadHalls(db.gateway)).halls).toHaveLength(1)
  })
})

describe('the merit book', () => {
  const entry = (
    hallId: string,
    more: Partial<MeritEntryInput> = {}
  ): MeritEntryInput => ({
    hallId,
    name: 'Vạn Trí Minh',
    personId: null,
    anonymous: false,
    amount: 500_000,
    day: '2026-02-17',
    purpose: '',
    note: '',
    ...more
  })
  const record = async (
    hallId: string,
    more: Partial<MeritEntryInput> = {}
  ) => {
    const saved = await saveMeritEntry(db.gateway, entry(hallId, more))
    if (saved.status !== 'saved') throw new Error(saved.status)
    return saved.id
  }
  const account = {
    bin: '970436',
    account: '0123456789',
    holder: 'VAN TRI MINH',
    note: ''
  }

  test('a contribution is recorded, edited and deleted; the book reads newest first, each hall its own', async () => {
    const main = await hall()
    const branch = await hall({ name: 'Chi hai', sort_order: 1 })
    const first = await record(main, { day: '2025-03-01' })
    const second = await record(main, { name: 'Vạn Thị Hoa', amount: 0 })
    await record(branch, { name: 'Chi hai' })

    expect(
      ((await loadMeritBook(db.gateway, main)) ?? []).map((e) => [
        e.id,
        e.name,
        e.amount
      ])
    ).toEqual([
      [second, 'Vạn Thị Hoa', 0],
      [first, 'Vạn Trí Minh', 500_000]
    ])

    expect(
      await saveMeritEntry(
        db.gateway,
        entry(main, { id: first, amount: 700_000, purpose: 'Giỗ tổ' })
      )
    ).toEqual({ status: 'saved', id: first })
    expect(await deleteMeritEntry(db.gateway, second)).toBe(true)
    expect(await loadMeritBook(db.gateway, main)).toMatchObject([
      { id: first, amount: 700_000, purpose: 'Giỗ tổ', day: '2026-02-17' }
    ])
    expect(
      ((await loadMeritBook(db.gateway, branch)) ?? []).map((e) => e.name)
    ).toEqual(['Chi hai'])
  })

  test('an anonymous entry keeps its name out of the row members read', async () => {
    const main = await hall()
    const giver = (await personsRepository(db.gateway).create({
      full_name: 'Vạn Trí Minh',
      gender: 'male'
    }))!
    const id = await record(main, { anonymous: true, personId: giver.id })
    const publicRows = () => db.gateway.select('hall_merit_entries', {})
    const hiddenRows = () => db.gateway.select('hall_merit_private', {})

    expect(await publicRows()).toMatchObject([
      { contributor_name: '', person_id: null, anonymous: true }
    ])
    expect(await hiddenRows()).toMatchObject([
      { entry_id: id, contributor_name: 'Vạn Trí Minh', person_id: giver.id }
    ])
    // Who may read the name kept apart (an administrator) sees who gave it.
    expect(await loadMeritBook(db.gateway, main)).toMatchObject([
      { name: 'Vạn Trí Minh', personId: giver.id, anonymous: true }
    ])

    await saveMeritEntry(db.gateway, entry(main, { id, anonymous: false }))
    expect(await publicRows()).toMatchObject([
      { contributor_name: 'Vạn Trí Minh', anonymous: false }
    ])
    expect(await hiddenRows()).toEqual([])

    await saveMeritEntry(db.gateway, entry(main, { id, anonymous: true }))
    expect(await publicRows()).toMatchObject([{ contributor_name: '' }])
    expect(await hiddenRows()).toHaveLength(1)
  })

  test('names that cannot be read are not taken for no names: the book stays closed and they are kept', async () => {
    const main = await hall()
    const id = await record(main, { anonymous: true })
    const unreadable = intercept(db.gateway, (operation, table) =>
      operation === 'select' && table === 'hall_merit_private'
        ? 'fail'
        : undefined
    )
    expect(await loadMeritBook(unreadable, main)).toBeNull()
    // The page says the book could not be read instead of showing an empty one.
    const page = await loadHallPage({ ...db, gateway: unreadable }, null, main)
    expect(page).toMatchObject({ merit: [], meritUnreadable: true })
    expect((await loadHallPage(db, null, main)).meritUnreadable).toBe(false)
    expect(await db.gateway.select('hall_merit_private', {})).toMatchObject([
      { entry_id: id }
    ])
  })

  test.each(['fail', 'refuse'] as const)(
    'an anonymous entry whose name cannot be stored (%s) is not recorded at all',
    async (verdict) => {
      const main = await hall()
      const gateway = intercept(db.gateway, (operation, table) =>
        operation === 'upsert' && table === 'hall_merit_private'
          ? verdict
          : undefined
      )
      expect(
        await saveMeritEntry(gateway, entry(main, { anonymous: true }))
      ).toEqual({ status: 'refused' })
      expect(await db.gateway.select('hall_merit_entries', {})).toEqual([])
    }
  )

  test('an entry that cannot be stored writes nothing and says what is wrong', async () => {
    const main = await hall()
    const save = (more: Partial<MeritEntryInput>) =>
      saveMeritEntry(db.gateway, entry(main, more))
    expect(await save({ name: ' ' })).toEqual({
      status: 'invalid',
      error: { code: 'nameRequired' }
    })
    expect(await save({ amount: -1 })).toMatchObject({
      error: { code: 'badAmount' }
    })
    expect(await save({ day: '2026-02-30' })).toMatchObject({
      error: { code: 'badDay' }
    })
    expect(await save({ id: crypto.randomUUID() })).toEqual({
      status: 'refused'
    })
    expect(await deleteMeritEntry(db.gateway, crypto.randomUUID())).toBe(false)
    expect(await deleteMeritEntry(db.gateway, 'not-an-id')).toBe(false)
    expect(await loadMeritBook(db.gateway, main)).toEqual([])
  })

  test('the hall keeps its account; an account that cannot be one is not saved', async () => {
    const input = { name: 'Nhà thờ họ Vạn' } as HallInput
    const saved = await saveHall(db.gateway, {
      ...input,
      meritAccount: account
    })
    expect(saved.status).toBe('saved')
    const page = await loadHallPage(db)
    expect(page.hall).toMatchObject({
      meritEnabled: true,
      meritAccount: account
    })

    expect(
      await saveHall(db.gateway, {
        ...input,
        meritAccount: { ...account, account: '0123-456' }
      })
    ).toEqual({ status: 'invalid', error: { code: 'badMeritAccount' } })
  })

  test('the page shows the book until it is turned off; deleting the hall removes it', async () => {
    const main = await hall()
    const other = await hall({ name: 'Chi hai', sort_order: 1 })
    await record(main, { anonymous: true })
    await record(other)
    expect((await loadHallPage(db, main)).merit).toHaveLength(1)

    await halls().update(main, { merit_enabled: false })
    expect((await loadHallPage(db, main)).merit).toEqual([])

    expect(await deleteHall(db.gateway, main)).toBe('deleted')
    expect(await db.gateway.select('hall_merit_entries', {})).toMatchObject([
      { hall_id: other }
    ])
    expect(await db.gateway.select('hall_merit_private', {})).toEqual([])
  })

  test('a database older than the book: an empty book, the hall saved without its account', async () => {
    const main = await hall()
    const older = new Proxy(db.gateway, {
      get(target, operation: keyof Gateway) {
        return async (table: string, ...rest: unknown[]) => {
          if (table.startsWith('hall_merit'))
            throw new ConnectorError('missing_table', table)
          const row = (operation === 'update' ? rest[1] : rest[0]) as unknown
          if (JSON.stringify(row ?? '').includes('merit_account'))
            throw new ConnectorError('missing_column', 'merit_account')
          return (target[operation] as (...args: unknown[]) => unknown)(
            table,
            ...rest
          )
        }
      }
    }) as Gateway
    expect(await loadMeritBook(older, main)).toEqual([])
    expect(await saveMeritEntry(older, entry(main))).toEqual({
      status: 'missing'
    })
    expect(
      await saveHall(older, {
        name: 'Từ đường',
        id: main,
        meritAccount: account
      } as HallInput)
    ).toEqual({ status: 'saved', id: main })
    expect((await loadHalls(db.gateway)).halls[0].name).toBe('Từ đường')
  })
})
