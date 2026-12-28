import { describe, expect, test } from 'bun:test'

import {
  shellFileDriver,
  shellSqlDriver,
  type Invoke
} from '@/connectors/local/shellDriver'

import { backupLogKey, parsePreviewTrees } from './trees'

describe('family trees of a device', () => {
  test('every command of the drivers names its tree', async () => {
    const calls: { command: string; tree: unknown }[] = []
    const invoke = (async (command, args, options) => {
      calls.push({
        command,
        tree:
          args instanceof Uint8Array ? options?.headers['x-tree'] : args?.tree
      })
      return command === 'sql_query' ? [] : new ArrayBuffer(0)
    }) as Invoke
    const sql = shellSqlDriver(invoke, 'abc')
    const files = shellFileDriver(invoke, 'abc', (path) => path)
    await sql.query('SELECT 1', [])
    await sql.batch([])
    await files.write('avatars/a.jpg', new Blob(['a']))
    await files.read('avatars/a.jpg')
    await files.remove('avatars/a.jpg')
    expect(calls.map((call) => call.command)).toEqual([
      'sql_query',
      'sql_batch',
      'file_write',
      'file_read',
      'file_remove'
    ])
    expect(calls.every((call) => call.tree === 'abc')).toBe(true)
  })

  test('each tree has a backup reminder of its own', () => {
    expect(backupLogKey('a')).not.toBe(backupLogKey('b'))
  })

  test('a stored preview list that cannot be read is no tree', () => {
    const tree = { id: '1a', name: 'Họ Nguyễn' }
    expect(parsePreviewTrees(JSON.stringify([tree, { id: 2 }, null]))).toEqual([
      tree
    ])
    for (const text of [null, '', '{', '{"id":"x"}']) {
      expect(parsePreviewTrees(text)).toEqual([])
    }
  })
})
