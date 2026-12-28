import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import {
  intercept,
  openSqlite,
  type TestConnector
} from '@/connectors/testing/sqlite'
import {
  openBackupArchive,
  type BackupArchive
} from '@/core/backup/backupArchive'
import {
  familySettingsRepository,
  galleryRepository,
  hallsRepository,
  personsRepository,
  relationshipsRepository
} from '@/repositories'
import {
  validateImportPayload,
  type BackupPayload,
  type ImportPayload
} from '@/utils/backupPayload'
import { emptyHallInput, parseHallInput } from '@/utils/hall'

import {
  buildBackupArchive,
  exportBackup,
  restoreBackup,
  restorePhotos
} from '.'

const JPEG = [0xff, 0xd8, 0xff, 0xe0]
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const image = (header: number[], ...rest: number[]) =>
  new Blob([new Uint8Array([...header, ...rest])])

let source: TestConnector
let target: TestConnector
let logged: typeof console.error

beforeEach(async () => {
  source = await openSqlite()
  target = await openSqlite()
  logged = console.error
  console.error = () => {}
})
afterEach(() => {
  console.error = logged
  source.close()
  target.close()
})

/** Two members (one with an avatar), a hall, a tagged photo and a photo of the hall. */
async function seed(db = source) {
  const persons = personsRepository(db.gateway)
  const parent = (await persons.create({
    full_name: 'An',
    gender: 'male',
    avatar_url: 'an-1.jpg'
  }))!.id
  const child = (await persons.create({ full_name: 'Binh', gender: 'female' }))!
    .id
  await relationshipsRepository(db.gateway).create([
    { type: 'biological_child', person_a: parent, person_b: child }
  ])
  const parsed = parseHallInput({ ...emptyHallInput(), name: 'Main hall' })
  if ('error' in parsed) throw new Error(parsed.error.code)
  const hall = (await hallsRepository(db.gateway).create(parsed.row))!
  await familySettingsRepository(db.gateway).update({ introduction: 'Hello' })

  const gallery = galleryRepository(db.gateway)
  const reunion = (await gallery.create({
    title: 'Reunion',
    description: 'Everyone',
    image_url: 'reunion.png',
    event_date: '2020-02-03'
  }))!
  await gallery.addTags(reunion, [parent, child])
  const altar = (await gallery.create({
    title: 'Altar',
    image_url: 'folder/altar.jpg',
    hall_id: hall
  }))!

  await db.files.upload('avatars', 'an-1.jpg', image(JPEG, 1), {
    contentType: 'image/jpeg'
  })
  await db.files.upload('gallery', 'reunion.png', image(PNG, 2, 3), {
    contentType: 'image/png'
  })
  await db.files.upload('gallery', 'folder/altar.jpg', image(JPEG, 4, 5, 6), {
    contentType: 'image/jpeg'
  })
  return { parent, child, hall, reunion, altar }
}

/** Every row a backup holds, without what a restore sets anew. */
async function rows(db: TestConnector) {
  const { timestamp, ...rest } = await exportBackup(db.gateway)
  void timestamp
  return {
    ...rest,
    persons: rest.persons
      .map((person) => ({ ...person, created_at: '', updated_at: '' }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    relationships: rest.relationships.map((link) => ({
      ...link,
      id: '',
      updated_at: ''
    })),
    gallery_items: [...(rest.gallery_items ?? [])].sort((a, b) =>
      a.id.localeCompare(b.id)
    )
  }
}

async function files(db: TestConnector) {
  const all: Record<string, number[]> = {}
  for (const [path, blob] of db.stored) all[path] = [...(await blob.bytes())]
  return all
}

/** The .zip of the source, opened again as the restore page does. */
async function backup(payload?: BackupPayload) {
  const built = await buildBackupArchive(
    source.files,
    payload ?? (await exportBackup(source.gateway))
  )
  const archive = (await openBackupArchive(built.archive)) as BackupArchive
  const file = archive.payload as ImportPayload
  expect(validateImportPayload(file, (key) => key)).toBeNull()
  return { built, archive, file }
}

describe('backup with photos', () => {
  test('export then restore into an empty database gives the same rows and files', async () => {
    await seed()
    const progress: string[] = []
    const { built, archive, file } = await backup()
    expect(built).toMatchObject({ photos: 3, missing: [] })
    expect(archive.photoCount).toBe(3)

    await restoreBackup(target, file)
    const report = await restorePhotos(target, archive, file, {
      onProgress: (done, total) => progress.push(`${done}/${total}`)
    })

    expect(report).toEqual({ avatars: 1, gallery: 2, missing: [], failed: [] })
    expect(await rows(target)).toEqual(await rows(source))
    expect(await files(target)).toEqual(await files(source))
    expect(Object.keys(await files(target)).sort()).toEqual([
      'avatars/an-1.jpg',
      'gallery/folder/altar.jpg',
      'gallery/reunion.png'
    ])
    expect(progress[0]).toBe('0/3')
    expect(progress.at(-1)).toBe('3/3')
  })

  test('a photo missing from the archive is listed, the data and the other photos are restored', async () => {
    const { reunion, altar } = await seed()
    await source.files.remove('gallery', ['reunion.png'])
    const { built, archive, file } = await backup()
    expect(built).toMatchObject({ photos: 2, missing: ['gallery/reunion.png'] })

    await restoreBackup(target, file)
    const report = await restorePhotos(target, archive, file)

    expect(report).toEqual({
      avatars: 1,
      gallery: 1,
      missing: ['gallery/reunion.png'],
      failed: []
    })
    const restored = await rows(target)
    expect(restored.persons).toEqual((await rows(source)).persons)
    // No row without its file.
    expect(restored.gallery_items.map((item) => item.id)).toEqual([altar])
    expect(restored.gallery_item_persons).toEqual([])
    expect(restored.gallery_items.map((item) => item.id)).not.toContain(reunion)
  })

  test('a backup of the previous version, without photos, still restores', async () => {
    await seed()
    const file = JSON.parse(
      JSON.stringify(await exportBackup(source.gateway))
    ) as ImportPayload
    file.version = 7
    delete file.gallery_items
    expect(validateImportPayload(file, (key) => key)).toBeNull()

    const done = await restoreBackup(target, file)
    expect(done.imported.persons).toBe(2)
    const restored = await rows(target)
    expect(restored.persons).toEqual((await rows(source)).persons)
    expect(restored.ancestral_halls).toHaveLength(1)
    expect(restored.gallery_items).toEqual([])
  })

  test('restoring into the database the backup came from keeps its photos once', async () => {
    await seed()
    const before = { rows: await rows(source), files: await files(source) }
    const { archive, file } = await backup()

    await restoreBackup(source, file)
    const report = await restorePhotos(source, archive, file)

    expect(report).toEqual({ avatars: 1, gallery: 2, missing: [], failed: [] })
    expect(await rows(source)).toEqual(before.rows)
    expect(await files(source)).toEqual(before.files)
  })

  test('a file that is not an image, or that cannot be stored, is reported and gets no row', async () => {
    const { reunion } = await seed()
    await source.files.upload('gallery', 'reunion.png', new Blob(['<html>']), {
      contentType: 'image/png'
    })
    const { archive, file } = await backup()
    await restoreBackup(target, file)
    const refusing = {
      ...target.files,
      upload: async (...args: Parameters<typeof target.files.upload>) => {
        if (args[1] === 'an-1.jpg') throw new Error('disk full')
        return target.files.upload(...args)
      }
    }

    const report = await restorePhotos(
      { gateway: target.gateway, files: refusing },
      archive,
      file
    )

    expect(report.avatars).toBe(0)
    expect(report.gallery).toBe(1)
    expect(report.failed.map((entry) => entry.file).sort()).toEqual([
      'avatars/an-1.jpg',
      'gallery/reunion.png'
    ])
    expect(
      report.failed.find((entry) => entry.file.startsWith('avatars'))
    ).toMatchObject({ error: 'disk full' })
    const ids = (await rows(target)).gallery_items.map((item) => item.id)
    expect(ids).not.toContain(reunion)
    expect([...target.stored.keys()]).toEqual(['gallery/folder/altar.jpg'])
  })

  test('a photo whose row cannot be written leaves no file behind', async () => {
    await seed()
    const { archive, file } = await backup()
    await restoreBackup(target, file)
    const gateway = intercept(target.gateway, (operation, table) =>
      operation === 'insert' && table === 'gallery_items' ? 'fail' : undefined
    )

    const report = await restorePhotos(
      { gateway, files: target.files },
      archive,
      file
    )

    expect(report.gallery).toBe(0)
    expect(report.failed).toHaveLength(2)
    expect([...target.stored.keys()]).toEqual(['avatars/an-1.jpg'])
  })

  test('the export of a branch holds only the avatars of its members', async () => {
    const { child } = await seed()
    const { built } = await backup(await exportBackup(source.gateway, child))
    const archive = (await openBackupArchive(built.archive)) as BackupArchive
    expect(built.photos).toBe(2)
    expect(
      await archive.photo({ bucket: 'avatars', path: 'an-1.jpg' })
    ).toBeNull()
  })

  test('a ZIP without backup.json is not a backup with photos', async () => {
    const { ZipWriter } = await import('@/core/backup/zipArchive')
    const writer = new ZipWriter()
    await writer.add('persons.csv', new Blob(['id']))
    expect(await openBackupArchive(writer.finish())).toBeNull()

    const nested = new ZipWriter()
    await nested.add('giapha/backup.json', new Blob(['{"persons":[]}']))
    await nested.add('giapha/avatars/a.jpg', image(JPEG))
    const opened = await openBackupArchive(nested.finish())
    expect(opened?.payload).toEqual({ persons: [] })
    expect(
      (await opened!.photo({ bucket: 'avatars', path: 'a.jpg' }))?.size
    ).toBe(4)
  })
})
