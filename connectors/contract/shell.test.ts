import { renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'

import { afterAll, describe, expect, test } from 'bun:test'

import { openBackupArchive } from '@/core/backup/backupArchive'
import {
  buildBackupArchive,
  exportBackup,
  restoreBackup,
  restorePhotos
} from '@/services/backup'
import type { ImportPayload } from '@/utils/backupPayload'

import { createLocalConnector } from '../local'
import { bunSqliteDriver } from '../local/bunSqliteDriver'
import { createLocalGateway } from '../local/gateway'
import { migrate } from '../local/migrate'
import { createLocalQueries } from '../local/queries'
import { shellFileDriver, shellSqlDriver } from '../local/shellDriver'
import {
  openBridge,
  temporaryDataFolder,
  type Bridge
} from '../testing/shellBridge'
import { describeQueriesContract, storeFamily } from './queries'
import { describeGatewayContract } from './scenarios'

// The contract on the desktop app's own database code: every call goes through the Tauri
// commands of src-tauri/src (the real command handling, no window). Not part of
// `bun test`: it needs the compiled bridge, so it runs before a release:
//
//   cargo build --manifest-path src-tauri/Cargo.toml --example bridge
//   SHELL_BRIDGE=src-tauri/target/debug/examples/bridge bun test connectors/contract/shell.test.ts

const binary = process.env.SHELL_BRIDGE

if (!binary) {
  test.skip('shell contract (set SHELL_BRIDGE to the compiled bridge)', () => {})
} else {
  const folders: { remove(): void }[] = []
  const bridges: Bridge[] = []
  afterAll(async () => {
    await Promise.all(bridges.map((bridge) => bridge.close()))
    folders.forEach((folder) => folder.remove())
  })

  /**
   * What the call failed with. Not `expect(...).rejects`: it waits by running the event loop
   * inside itself, which on Windows can hang for good while the bridge's answer comes in.
   */
  const refusal = (call: Promise<unknown>) =>
    call.then(
      () => {
        throw new Error('the call was not refused')
      },
      (failure: unknown) => failure
    )

  interface Tree {
    id: string
    name: string
  }

  /**
   * The shell on a data folder: a new one with one family tree, or the first tree of a
   * folder a closed shell left.
   */
  const openShell = async (path?: string) => {
    let folder = path
    if (!folder) {
      const made = temporaryDataFolder()
      folders.push(made)
      folder = made.path
    }
    const bridge = openBridge(binary, folder)
    bridges.push(bridge)
    const tree = path
      ? (await bridge.invoke<Tree[]>('tree_list'))[0]
      : await bridge.invoke<Tree>('tree_create', { name: 'Họ Nguyễn' })
    return { bridge, folder, tree, sql: shellSqlDriver(bridge.invoke, tree.id) }
  }

  describeGatewayContract('desktop shell (Tauri commands)', async () => {
    const { bridge, sql } = await openShell()
    await migrate(sql)
    return { gateway: createLocalGateway(sql), close: () => bridge.close() }
  })

  describeQueriesContract('desktop shell (Tauri commands)', async (family) => {
    const { bridge, sql } = await openShell()
    await migrate(sql)
    await storeFamily(createLocalGateway(sql), family)
    return { queries: createLocalQueries(sql), close: () => bridge.close() }
  })

  describe('desktop shell: the data on the device', () => {
    const connect = async (path?: string) => {
      const { bridge, folder, tree, sql } = await openShell(path)
      await migrate(sql)
      const files = shellFileDriver(
        bridge.invoke,
        tree.id,
        (file) => `asset://${file}`
      )
      return {
        bridge,
        folder,
        tree,
        sql,
        connector: createLocalConnector(sql, files)
      }
    }
    const photo = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0, 1, 2, 3])])
    const bytes = async (blob: Blob | null) =>
      blob && [...new Uint8Array(await blob.arrayBuffer())]

    test('migrations give the schema bun:sqlite gets', async () => {
      const { sql } = await connect()
      const reference = bunSqliteDriver()
      await migrate(reference)
      const schema = 'SELECT type, name, sql FROM sqlite_master ORDER BY name'
      expect(await sql.query(schema, [])).toEqual(
        await reference.query(schema, [])
      )
      reference.close()
    })

    test('a member and a photo are still there after a restart', async () => {
      const first = await connect()
      const [member] = await first.connector.gateway.insert('persons', [
        { full_name: 'Nguyễn Văn Ấn', gender: 'male' }
      ])
      await first.connector.files.upload('avatars', 'ảnh của ấn.jpg', photo, {
        contentType: 'image/jpeg'
      })
      await first.bridge.close()

      const second = await connect(first.folder)
      const stored = await second.connector.gateway.select('persons', {})
      expect(stored.map((row) => row.id)).toEqual([member.id])
      expect(stored[0].full_name).toBe('Nguyễn Văn Ấn')
      expect(
        await bytes(
          await second.connector.files.download('avatars', 'ảnh của ấn.jpg')
        )
      ).toEqual(await bytes(photo))
    })

    test('a missing file reads as none and may be removed', async () => {
      const { connector } = await connect()
      expect(await connector.files.download('avatars', 'none.jpg')).toBeNull()
      await connector.files.remove('avatars', ['none.jpg'])
    })

    test('a path out of the photo folder is refused by the shell itself', async () => {
      const { bridge, tree } = await connect()
      for (const path of ['../giapha.db', '/etc/hosts', 'avatars/../../x']) {
        expect(
          await refusal(bridge.invoke('file_read', { tree: tree.id, path }))
        ).toMatchObject({ kind: 'io' })
      }
    })

    test('a tree id that is not one of the trees is refused', async () => {
      const { bridge } = await connect()
      for (const tree of ['..', '../..', '', 'A', 'none', 'a/b']) {
        expect(
          await refusal(
            bridge.invoke('sql_query', { tree, sql: 'SELECT 1', params: [] })
          )
        ).toMatchObject({ kind: 'io' })
        expect(
          await refusal(
            bridge.invoke('file_read', { tree, path: 'avatars/a.jpg' })
          )
        ).toMatchObject({ kind: 'io' })
        expect(
          await refusal(bridge.invoke('tree_remove', { tree }))
        ).toMatchObject({ kind: 'io' })
      }
    })

    test('each tree has its own members and photos; removing one leaves the other', async () => {
      const first = await connect()
      const { bridge } = first
      const other = await bridge.invoke<Tree>('tree_create', {
        name: ' Họ Trần '
      })
      expect(other.name).toBe('Họ Trần')
      expect(await bridge.invoke<Tree[]>('tree_list')).toEqual([
        first.tree,
        other
      ])
      const sql = shellSqlDriver(bridge.invoke, other.id)
      await migrate(sql)
      const second = createLocalConnector(
        sql,
        shellFileDriver(bridge.invoke, other.id, (file) => `asset://${file}`)
      )

      const [kept] = await first.connector.gateway.insert('persons', [
        { full_name: 'Nguyễn Văn Ấn', gender: 'male' }
      ])
      await second.gateway.insert('persons', [
        { full_name: 'Trần Thị Bình', gender: 'female' }
      ])
      await first.connector.files.upload('avatars', 'a.jpg', photo, {
        contentType: 'image/jpeg'
      })
      expect(await second.files.download('avatars', 'a.jpg')).toBeNull()
      await second.files.upload('avatars', 'b.jpg', photo, {
        contentType: 'image/jpeg'
      })

      await bridge.invoke('tree_remove', { tree: other.id })
      expect(await bridge.invoke<Tree[]>('tree_list')).toEqual([first.tree])
      // A page still open on the removed tree cannot bring it back.
      expect(
        await refusal(second.gateway.select('persons', {}))
      ).toBeInstanceOf(Error)
      expect(
        await refusal(
          second.files.upload('avatars', 'c.jpg', photo, {
            contentType: 'image/jpeg'
          })
        )
      ).toBeInstanceOf(Error)
      const stored = await first.connector.gateway.select('persons', {})
      expect(stored.map((row) => row.id)).toEqual([kept.id])
      expect(
        await bytes(await first.connector.files.download('avatars', 'a.jpg'))
      ).toEqual(await bytes(photo))
    })

    test('a tree needs a name', async () => {
      const { bridge } = await connect()
      for (const name of ['', '   ', 'x'.repeat(101)]) {
        expect(
          await refusal(bridge.invoke('tree_create', { name }))
        ).toMatchObject({ kind: 'io' })
      }
    })

    test('a database left by an app from before there were several trees becomes the first tree', async () => {
      const old = await connect()
      const [member] = await old.connector.gateway.insert('persons', [
        { full_name: 'Lê Văn Cường', gender: 'male' }
      ])
      await old.connector.files.upload('avatars', 'c.jpg', photo, {
        contentType: 'image/jpeg'
      })
      await old.bridge.close()
      // The old layout: the database and the photos in the data folder itself.
      const tree = join(old.folder, 'trees', old.tree.id)
      renameSync(join(tree, 'giapha.db'), join(old.folder, 'giapha.db'))
      renameSync(join(tree, 'files'), join(old.folder, 'files'))
      rmSync(join(old.folder, 'trees'), { recursive: true })

      const now = await connect(old.folder)
      expect(now.tree).toEqual({ id: '0', name: '' })
      const stored = await now.connector.gateway.select('persons', {})
      expect(stored.map((row) => row.id)).toEqual([member.id])
      expect(
        await bytes(await now.connector.files.download('avatars', 'c.jpg'))
      ).toEqual(await bytes(photo))
    })

    test('a backup with photos restores into a new data folder', async () => {
      const source = await connect()
      const [member] = await source.connector.gateway.insert('persons', [
        { full_name: 'Trần Thị Bình', gender: 'female', avatar_url: 'binh.jpg' }
      ])
      await source.connector.files.upload('avatars', 'binh.jpg', photo, {
        contentType: 'image/jpeg'
      })
      const data = await exportBackup(source.connector.gateway)
      const { archive, missing } = await buildBackupArchive(
        source.connector.files,
        data,
        () => {}
      )
      expect(missing).toEqual([])

      const target = await connect()
      const opened = await openBackupArchive(archive)
      if (!opened) throw new Error('the archive holds no backup')
      const payload = opened.payload as ImportPayload
      const outcome = await restoreBackup(target.connector, payload)
      expect(outcome.imported.persons).toBe(1)
      const report = await restorePhotos(target.connector, opened, payload)
      expect(report).toMatchObject({ avatars: 1, missing: [], failed: [] })
      const restored = await target.connector.gateway.select('persons', {})
      expect(restored.map((row) => row.id)).toEqual([member.id])
      expect(
        await bytes(
          await target.connector.files.download('avatars', 'binh.jpg')
        )
      ).toEqual(await bytes(photo))
    })
  })
}
