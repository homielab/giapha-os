import {
  afterEach,
  beforeEach,
  describe,
  expect,
  setSystemTime,
  test
} from 'bun:test'

import { eq } from '../query'
import { bunSqliteDriver } from './bunSqliteDriver'
import { createLocalGateway } from './gateway'
import { migrate } from './migrate'

// `updated_at` tells a save that someone else changed the row, so what a write returns must
// be what is stored, and no two writes may leave the same value. The clock stands still
// here: every write falls in the same millisecond.

const NOW = '2026-05-01T08:00:00.999Z'
const EARLIER = '2026-05-01T07:00:00.000Z'
const LATER = '2026-05-01T09:00:00.000Z'

let driver: ReturnType<typeof bunSqliteDriver>
let gateway: ReturnType<typeof createLocalGateway>
let id: string

const stored = async () =>
  (await gateway.select('persons', { where: [eq('id', id)] }))[0]
const update = async (note: string) =>
  (
    await gateway.update('persons', { note }, [eq('id', id)], {
      returning: ['note', 'updated_at']
    })
  )[0]
const upsert = async (note: string, more: { updated_at?: string } = {}) =>
  (
    await gateway.upsert(
      'persons',
      [{ id, full_name: 'Nguyễn Văn An', gender: 'male', note, ...more }],
      { onConflict: ['id'], returning: ['note', 'updated_at'] }
    )
  )[0]

beforeEach(async () => {
  setSystemTime(new Date(NOW))
  driver = bunSqliteDriver()
  await migrate(driver)
  gateway = createLocalGateway(driver)
  const [row] = await gateway.insert('persons', [
    { full_name: 'Nguyễn Văn An', gender: 'male' }
  ])
  id = row.id
})
afterEach(() => {
  driver.close()
  setSystemTime()
})

for (const [name, write] of [
  ['update', update],
  ['upsert', upsert]
] as const) {
  describe(`${name} of a row that exists`, () => {
    test('writes of one millisecond return the stored updated_at, each a later one', async () => {
      const seen = [(await stored()).updated_at]
      expect(seen).toEqual([NOW])
      for (const note of ['first', 'second', 'third']) {
        const written = await write(note)
        expect(written.note).toBe(note)
        expect(written.updated_at).toBe((await stored()).updated_at)
        expect(written.updated_at > seen.at(-1)!).toBe(true)
        seen.push(written.updated_at)
      }
    })

    test('takes the current time once the clock has moved', async () => {
      await write('first')
      setSystemTime(new Date(LATER))
      expect((await write('second')).updated_at).toBe(LATER)
    })

    test('a clock set back still gives a later value', async () => {
      setSystemTime(new Date(EARLIER))
      const written = await write('first')
      expect(written.updated_at > NOW).toBe(true)
      expect(written.updated_at).toBe((await stored()).updated_at)
    })
  })
}

test('an updated_at given to an upsert never replaces the one of a row that exists', async () => {
  const written = await upsert('first', { updated_at: NOW })
  expect(written.updated_at > NOW).toBe(true)
  expect(written.updated_at).toBe((await stored()).updated_at)
})
