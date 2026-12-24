import { eq, escapeLike, isIn, like, type Gateway } from '@/connectors'
import type { NewRow, Row } from '@/core'

export type GalleryItemRow = Row<'gallery_items'>
export type GalleryTagRow = Row<'gallery_item_persons'>

/** Photos and the members tagged in them. */
export function galleryRepository(gateway: Gateway) {
  return {
    /** Adds a photo; its id, or `null` when the data source did not return it. */
    async create(row: NewRow<'gallery_items'>): Promise<string | null> {
      const rows = await gateway.insert('gallery_items', [row])
      return rows[0]?.id ?? null
    },

    /** Changes one photo; false when no row was changed (the user may not). */
    async update(id: string, changes: Partial<GalleryItemRow>) {
      const rows = await gateway.update('gallery_items', changes, [
        eq('id', id)
      ])
      return rows.length > 0
    },

    /** Deletes one photo; false when no row was deleted (the user may not). */
    async remove(id: string) {
      const rows = await gateway.remove('gallery_items', [eq('id', id)])
      return rows.length > 0
    },

    /**
     * Whether a photo still points at the stored file. `image_url` holds the path or an old
     * full URL ending in it, so the path is searched for literally: `_` and `%` in a file
     * name match only themselves.
     */
    async isFileUsed(path: string) {
      const rows = await gateway.select('gallery_items', {
        columns: ['id'],
        where: [like('image_url', `%${escapeLike(path)}%`)],
        limit: 1
      })
      return rows.length > 0
    },

    /** Every photo, oldest first. */
    listAll(): Promise<GalleryItemRow[]> {
      return gateway.select('gallery_items', {
        orderBy: [{ column: 'created_at' }]
      })
    },

    /** The newest photos marked as a hall's. */
    listOfHall(hallId: string, limit: number): Promise<GalleryItemRow[]> {
      return gateway.select('gallery_items', {
        where: [eq('hall_id', hallId)],
        orderBy: [
          { column: 'event_date', descending: true, nulls: 'last' },
          { column: 'created_at', descending: true }
        ],
        limit
      })
    },

    /** The tags of the given photos, ordered by photo then member. */
    listTags(itemIds: readonly string[]): Promise<GalleryTagRow[]> {
      return gateway.select('gallery_item_persons', {
        where: [isIn('gallery_item_id', itemIds)]
      })
    },

    /** Every tag, ordered by photo then member. */
    listAllTags(): Promise<GalleryTagRow[]> {
      return gateway.select('gallery_item_persons')
    },

    /** The ids of the members tagged in one photo. */
    async listTagged(itemId: string): Promise<string[]> {
      const rows = await gateway.select('gallery_item_persons', {
        columns: ['person_id'],
        where: [eq('gallery_item_id', itemId)]
      })
      return rows.map((row) => row.person_id)
    },

    /** How many tags were removed: 0 when the user may not remove them. */
    async removeTags(itemId: string, personIds: readonly string[]) {
      const rows = await gateway.remove('gallery_item_persons', [
        eq('gallery_item_id', itemId),
        isIn('person_id', personIds)
      ])
      return rows.length
    },

    async addTags(itemId: string, personIds: readonly string[]) {
      await gateway.insert(
        'gallery_item_persons',
        personIds.map((person_id) => ({ gallery_item_id: itemId, person_id }))
      )
    }
  }
}

export type GalleryRepository = ReturnType<typeof galleryRepository>
