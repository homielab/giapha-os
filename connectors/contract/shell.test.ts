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

  /** The shell on a data folder: a new one, or one a closed shell left. */
  const openShell = (path?: string) => {
    let folder = path
    if (!folder) {
      const made = temporaryDataFolder()
      folders.push(made)
      folder = made.path
    }
    const bridge = openBridge(binary, folder)
    bridges.push(bridge)
    return { bridge, folder, sql: shellSqlDriver(bridge.invoke) }
  }

  describeGatewayContract('desktop shell (Tauri commands)', async () => {
    const { bridge, sql } = openShell()
    await migrate(sql)
    return { gateway: createLocalGateway(sql), close: () => bridge.close() }
  })

  describeQueriesContract('desktop shell (Tauri commands)', async (family) => {
    const { bridge, sql } = openShell()
    await migrate(sql)
    await storeFamily(createLocalGateway(sql), family)
    return { queries: createLocalQueries(sql), close: () => bridge.close() }
  })

  describe('desktop shell: the data on the device', () => {
    const connect = async (path?: string) => {
      const { bridge, folder, sql } = openShell(path)
      await migrate(sql)
      const files = shellFileDriver(bridge.invoke, (file) => `asset://${file}`)
      return {
        bridge,
        folder,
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
      const { bridge } = await connect()
      for (const path of ['../giapha.db', '/etc/hosts', 'avatars/../../x']) {
        await expect(
          bridge.invoke('file_read', { path })
        ).rejects.toMatchObject({ kind: 'io' })
      }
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
