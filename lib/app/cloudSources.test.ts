import { describe, expect, test } from 'bun:test'

import {
  cloudSourceFor,
  isCloudSourceId,
  parseCloudSources
} from './cloudSources'

const info = {
  site: 'https://giapha.example.com',
  name: 'Họ Vạn',
  supabaseUrl: 'https://abc.supabase.co',
  publishableKey: 'pk',
  schemaVersion: '2026_x'
}

describe('the family sites the app is connected to', () => {
  test('an id of a site is never the id of a tree on this device', () => {
    const source = cloudSourceFor(info, [], () => 'abc123')
    expect(isCloudSourceId(source.id)).toBe(true)
    // Trees on the device: lower-case letters and digits only.
    expect(/^[a-z0-9]{1,40}$/.test(source.id)).toBe(false)
    expect(isCloudSourceId('abc123')).toBe(false)
    expect(isCloudSourceId(null)).toBe(false)
  })

  test('one source per site: the same address keeps its id and takes the new answer', () => {
    const first = cloudSourceFor(info, [], () => 'one')
    const again = cloudSourceFor(
      { ...info, name: 'Họ Vạn (mới)', supabaseUrl: 'https://new.supabase.co' },
      [first],
      () => 'two'
    )
    expect(again.id).toBe(first.id)
    expect(again.name).toBe('Họ Vạn (mới)')
    expect(again.supabaseUrl).toBe('https://new.supabase.co')
    const other = cloudSourceFor(
      { ...info, site: 'https://other.example.com' },
      [first],
      () => 'two'
    )
    expect(other.id).not.toBe(first.id)
  })

  test('keeps where the site is, and nothing about the account', () => {
    const source = cloudSourceFor(info, [], () => 'one')
    expect(Object.keys(source).sort()).toEqual([
      'id',
      'name',
      'publishableKey',
      'site',
      'supabaseUrl'
    ])
  })

  test('an unreadable list is no source', () => {
    const source = cloudSourceFor(info, [], () => 'one')
    expect(parseCloudSources(JSON.stringify([source]))).toEqual([source])
    for (const text of [
      null,
      'not json',
      '{}',
      JSON.stringify([{ ...source, id: 'abc' }]),
      JSON.stringify([{ ...source, site: 5 }]),
      JSON.stringify([null])
    ]) {
      expect(parseCloudSources(text)).toEqual([])
    }
  })
})
