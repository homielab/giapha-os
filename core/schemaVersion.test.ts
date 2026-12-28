import { readdirSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, test } from 'bun:test'

import { APP_KNOWN_SCHEMA, APP_MIN_SCHEMA, schemaStatus } from './schemaVersion'

const migrations = readdirSync(
  path.join(import.meta.dir, '..', 'docs', 'migrations')
)
  .filter((file) => file.endsWith('.sql'))
  .map((file) => file.replace(/\.sql$/, ''))
  .sort()

describe('the database a family site has, seen from the app', () => {
  test('the newest migration is the one the code knows', () => {
    expect(APP_KNOWN_SCHEMA).toBe(migrations.at(-1)!)
  })

  test('the minimum is a real migration, not newer than the known one', () => {
    expect(migrations).toContain(APP_MIN_SCHEMA)
    expect(APP_MIN_SCHEMA <= APP_KNOWN_SCHEMA).toBe(true)
  })

  test('the newest migration answers with its own name on a hand-installed database', async () => {
    const sql = await Bun.file(
      path.join(
        import.meta.dir,
        '..',
        'docs',
        'migrations',
        `${APP_KNOWN_SCHEMA}.sql`
      )
    ).text()
    expect(sql).toContain(`'${APP_KNOWN_SCHEMA}'`)
  })

  test('older than the minimum, or unknown, is too old', () => {
    expect(schemaStatus(migrations[0])).toBe(
      migrations[0] < APP_MIN_SCHEMA ? 'too_old' : 'ok'
    )
    expect(schemaStatus('00000000000000_before_everything')).toBe('too_old')
    expect(schemaStatus(null)).toBe('too_old')
    expect(schemaStatus('')).toBe('too_old')
  })

  test('the minimum and the known one are fine, anything after is newer', () => {
    expect(schemaStatus(APP_MIN_SCHEMA)).toBe('ok')
    expect(schemaStatus(APP_KNOWN_SCHEMA)).toBe('ok')
    expect(schemaStatus('99990101000000_from_the_future')).toBe('newer')
  })
})
