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
  type HallInput
} from '@/utils/hall'

import {
  loadCeremonyEvents,
  loadHallForEdit,
  loadHallPage,
  loadHallPersons,
  loadHalls,
  loadMyPrayers,
  loadOfferings,
  offerIncense,
  saveHall,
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
    expect(await loadMyPrayers(db.gateway)).toEqual(
      new Map([[book[0].id, 'Cầu cho cả nhà bình an']])
    )
  })

  test('no prayer is stored when none is said', async () => {
    const id = await hall()
    await offer(id)
    expect(await loadMyPrayers(db.gateway)).toEqual(new Map())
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
    expect(await loadMyPrayers(db.gateway)).toEqual(new Map())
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
})
