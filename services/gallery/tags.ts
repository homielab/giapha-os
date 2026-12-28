import type { Gateway } from '@/connectors'
import type { GalleryItem } from '@/core/types'
import { galleryRepository } from '@/repositories'

/** Thrown when the photo is saved but its member tags could not be. */
export class GalleryTagsNotSavedError extends Error {
  constructor(detail: string) {
    super(`Gallery tags not saved: ${detail}`)
    this.name = 'GalleryTagsNotSavedError'
  }
}

const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

/**
 * Adds `person_ids` (the tagged members) to each photo with one query for the whole page.
 * A failed read is logged and leaves the photos untagged: the gallery still works, e.g. on
 * a database that has not been upgraded yet.
 */
export async function attachGalleryTags(
  gateway: Gateway,
  items: GalleryItem[]
): Promise<GalleryItem[]> {
  if (items.length === 0) return items
  const byItem = new Map<string, string[]>()
  try {
    const tags = await galleryRepository(gateway).listTags(
      items.map((item) => item.id)
    )
    for (const row of tags) {
      const list = byItem.get(row.gallery_item_id)
      if (list) list.push(row.person_id)
      else byItem.set(row.gallery_item_id, [row.person_id])
    }
  } catch (error) {
    console.error('Cannot load gallery tags:', message(error))
    byItem.clear()
  }
  return items.map((item) => ({
    ...item,
    person_ids: byItem.get(item.id) ?? []
  }))
}

/**
 * Makes `personIds` the members tagged in a photo: reads the current tags, removes the ones
 * that went and adds the new ones. A removal that removed nothing (the user may not) throws
 * too. Throws `GalleryTagsNotSavedError`; the photo itself is already saved by then.
 */
export async function saveGalleryTags(
  gateway: Gateway,
  itemId: string,
  personIds: readonly string[]
): Promise<void> {
  const gallery = galleryRepository(gateway)
  const wanted = [...new Set(personIds)]
  try {
    const have = new Set(await gallery.listTagged(itemId))
    const toRemove = [...have].filter((id) => !wanted.includes(id))
    const toAdd = wanted.filter((id) => !have.has(id))

    if (
      toRemove.length > 0 &&
      (await gallery.removeTags(itemId, toRemove)) === 0
    )
      throw new GalleryTagsNotSavedError('no tag removed')
    if (toAdd.length > 0) await gallery.addTags(itemId, toAdd)
  } catch (error) {
    if (error instanceof GalleryTagsNotSavedError) throw error
    throw new GalleryTagsNotSavedError(message(error))
  }
}
