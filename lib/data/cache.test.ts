import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import { customEventsRepository, personsRepository } from '@/repositories'
import { deleteCustomEvent, saveCustomEvent } from '@/services/events'

import {
  createDataCache,
  type DataCache,
  type DataState,
  type Resource
} from './cache'
import { eventSources } from './resources'

let db: TestConnector
let cache: DataCache
let logged: typeof console.error

beforeEach(async () => {
  db = await openSqlite()
  cache = createDataCache(db)
  logged = console.error
  console.error = () => {}
})
afterEach(() => {
  console.error = logged
  db.close()
})

/** Resolves once the resource's state passes `test`: no timers, each change is checked. */
function until<T>(
  resource: Resource<T>,
  test: (state: DataState<T>) => boolean,
  on: DataCache = cache
): Promise<DataState<T>> {
  return new Promise((resolve) => {
    const check = () => {
      const state = on.read(resource)
      if (!test(state)) return false
      resolve(state)
      return true
    }
    const stop = on.watch(resource, () => {
      if (check()) stop()
    })
    if (check()) stop()
  })
}

const loaded = <T>(state: DataState<T>) =>
  !state.loading && state.data !== undefined

/** A resource that counts its loads and answers when the test says so. */
function manual(tables: Resource<number>['tables'] = ['custom_events']) {
  const pending: {
    resolve(value: number): void
    reject(error: Error): void
  }[] = []
  const resource: Resource<number> = {
    key: 'manual',
    tables,
    load: () =>
      new Promise((resolve, reject) => pending.push({ resolve, reject }))
  }
  return { resource, pending }
}

const names = (
  state: DataState<Awaited<ReturnType<typeof eventSources.load>>>
) => state.data?.customEvents.map((event) => event.name).sort()

const event = {
  name: 'Họp mặt',
  event_date: '2026-12-01',
  location: null,
  content: null
}

describe('the events list follows what is written', () => {
  test('adding, changing and deleting an event loads the list again', async () => {
    const seen: (string[] | undefined)[] = []
    const stop = cache.watch(eventSources, () =>
      seen.push(names(cache.read(eventSources)))
    )
    expect(names(await until(eventSources, loaded))).toEqual([])

    const { gateway } = cache.connector
    await saveCustomEvent(gateway, event)
    await until(eventSources, (s) => names(s)?.length === 1)

    const [stored] = await customEventsRepository(db.gateway).list()
    await saveCustomEvent(gateway, { ...event, name: 'Tất niên' }, stored.id)
    await until(eventSources, (s) => names(s)?.[0] === 'Tất niên')

    await deleteCustomEvent(gateway, stored.id)
    await until(eventSources, (s) => !s.loading && names(s)?.length === 0)
    stop()
    // The list never went blank while it was loading again.
    expect(seen.slice(1)).not.toContain(undefined)
  })

  test('a write to a table it reads counts, whoever makes it', async () => {
    await until(eventSources, loaded)
    const stop = cache.watch(eventSources, () => {})
    await personsRepository(cache.connector.gateway).create({
      full_name: 'Nguyễn Văn An',
      gender: 'male',
      birth_month: 3,
      birth_day: 12
    })
    const state = await until(
      eventSources,
      (s) => !s.loading && s.data?.persons.length === 1
    )
    expect(state.data?.persons[0].full_name).toBe('Nguyễn Văn An')
    stop()
  })

  test('a member edited through the same connector loads the list again', async () => {
    const person = await personsRepository(db.gateway).create({
      full_name: 'Nguyễn Văn An',
      gender: 'male',
      birth_month: 3,
      birth_day: 12
    })
    const stop = cache.watch(eventSources, () => {})
    await until(eventSources, loaded)

    await personsRepository(cache.connector.gateway).update(person.id, {
      birth_day: 20
    })
    const state = await until(
      eventSources,
      (s) => !s.loading && s.data?.persons[0].birth_day === 20
    )
    expect(state.data?.persons).toHaveLength(1)
    stop()
  })
})

describe('whoever mounts the cache hears of each write', () => {
  test('after a write and after a procedure, also a failed one; not after a read', async () => {
    let writes = 0
    const { connector } = createDataCache(db, () => writes++)

    await customEventsRepository(connector.gateway).list()
    expect(writes).toBe(0)

    await saveCustomEvent(connector.gateway, event)
    expect(writes).toBe(1)

    const failed = connector.procedures.updateGenerations([
      { id: '00000000-0000-4000-8000-000000000000', generation: 2 }
    ])
    await expect(failed).rejects.toThrow()
    expect(writes).toBe(2)
  })

  test('a write that failed is not reported', async () => {
    let writes = 0
    const { connector } = createDataCache(
      {
        ...db,
        gateway: intercept(db.gateway, (operation) =>
          operation === 'insert' ? 'fail' : undefined
        )
      },
      () => writes++
    )
    await expect(saveCustomEvent(connector.gateway, event)).rejects.toThrow()
    expect(writes).toBe(0)
  })
})

describe('the data cache', () => {
  test('nothing is loaded until a screen watches, then once for all of them', async () => {
    const { resource, pending } = manual()
    expect(cache.read(resource)).toMatchObject({
      data: undefined,
      loading: true
    })
    expect(pending).toHaveLength(0)
    const stops = [
      cache.watch(resource, () => {}),
      cache.watch(resource, () => {})
    ]
    expect(pending).toHaveLength(1)
    pending[0].resolve(1)
    expect(await until(resource, loaded)).toEqual({
      data: 1,
      error: undefined,
      loading: false
    })
    expect(pending).toHaveLength(1)
    stops.forEach((stop) => stop())
  })

  test('the state is the same object until something changes', async () => {
    const { resource, pending } = manual()
    const stop = cache.watch(resource, () => {})
    pending[0].resolve(1)
    const state = await until(resource, loaded)
    expect(cache.read(resource)).toBe(state)
    stop()
  })

  test('a screen that comes back sees the old value while a new one loads', async () => {
    const { resource, pending } = manual()
    const leave = cache.watch(resource, () => {})
    pending[0].resolve(1)
    await until(resource, loaded)
    leave()

    const stop = cache.watch(resource, () => {})
    expect(cache.read(resource)).toMatchObject({ data: 1, loading: true })
    pending[1].resolve(2)
    expect((await until(resource, (s) => s.data === 2)).loading).toBe(false)
    stop()
  })

  test('only resources reading the written table load again', async () => {
    const { resource, pending } = manual(['gallery_items'])
    const stop = cache.watch(resource, () => {})
    pending[0].resolve(1)
    await until(resource, loaded)
    const loads = pending.length

    await saveCustomEvent(cache.connector.gateway, event)
    expect(pending).toHaveLength(loads)
    cache.invalidate('gallery_items')
    expect(pending).toHaveLength(loads + 1)
    expect(cache.read(resource)).toMatchObject({ data: 1, loading: true })
    stop()
  })

  test('a write that failed refreshes nothing', async () => {
    const failing = createDataCache({
      ...db,
      gateway: intercept(db.gateway, (operation) =>
        operation === 'insert' ? 'fail' : undefined
      )
    })
    const { resource, pending } = manual()
    const stop = failing.watch(resource, () => {})
    await expect(
      saveCustomEvent(failing.connector.gateway, event)
    ).rejects.toMatchObject({ message: 'boom' })
    expect(pending).toHaveLength(1)
    stop()
  })

  test('a procedure refreshes everything, also when it fails', async () => {
    const { resource, pending } = manual(['gallery_items'])
    const stop = cache.watch(resource, () => {})
    // No such member: the procedure changes nothing and fails.
    await expect(
      cache.connector.procedures.updateGenerations([
        { id: '99999999-9999-4999-8999-999999999999', generation: 1 }
      ])
    ).rejects.toMatchObject({ code: 'conflict' })
    expect(pending).toHaveLength(2)
    stop()
  })

  test('the answer of an overtaken load is dropped', async () => {
    const { resource, pending } = manual()
    const stop = cache.watch(resource, () => {})
    cache.invalidate('custom_events')
    expect(pending).toHaveLength(2)
    pending[1].resolve(2)
    await until(resource, loaded)
    pending[0].resolve(1)
    // Let the late answer arrive: every promise callback runs before the next task.
    await new Promise((resolve) => setImmediate(resolve))
    expect(cache.read(resource).data).toBe(2)
    stop()
  })

  test('a resource nobody watches is forgotten when its table is written', async () => {
    const { resource, pending } = manual()
    const leave = cache.watch(resource, () => {})
    pending[0].resolve(1)
    await until(resource, loaded)
    leave()
    expect(cache.read(resource).data).toBe(1)

    cache.invalidate('custom_events')
    expect(pending).toHaveLength(1)
    expect(cache.read(resource).data).toBeUndefined()
  })

  test('a first load that fails gives the error, and the next screen starts afresh', async () => {
    const { resource, pending } = manual()
    const stop = cache.watch(resource, () => {})
    pending[0].reject(new Error('offline'))
    const failed = await until(resource, (s) => s.error !== undefined)
    expect(failed).toMatchObject({ data: undefined, loading: false })
    expect((failed.error as Error).message).toBe('offline')

    stop()
    expect(cache.read(resource)).toMatchObject({
      error: undefined,
      loading: true
    })
    const again = cache.watch(resource, () => {})
    expect(pending).toHaveLength(2)
    again()
  })

  test('a reload that fails keeps what was shown', async () => {
    const { resource, pending } = manual()
    const stop = cache.watch(resource, () => {})
    pending[0].resolve(1)
    await until(resource, loaded)
    cache.invalidate('custom_events')
    pending[1].reject(new Error('offline'))
    const state = await until(resource, (s) => s.error !== undefined)
    expect(state).toMatchObject({ data: 1, loading: false })
    stop()
    // Still there for the next screen, which loads it again.
    expect(cache.read(resource).data).toBe(1)
  })
})
