import type { SupabaseClient } from '@supabase/supabase-js'

import type { GalleryItem } from '@/types'
import { EVENT_PERSON_COLUMNS } from '@/utils/eventPersons'
import { isMissingTable } from '@/utils/familySettings'
import { signGalleryRows } from '@/utils/gallery'

import { ceremonyEvents } from './ceremonies'
import { OFFERING_BOOK_SIZE, offeringFromRow } from './incense'
import { hallFromRow } from './read'
import { HALLS_TABLE, OFFERINGS_TABLE, PRAYERS_TABLE } from './tables'
import type { Hall, IncenseOffering } from './types'

export { HALLS_TABLE, OFFERINGS_TABLE, PRAYERS_TABLE }

export interface HallsResult {
  halls: Hall[]
  /**
   * 'missing': the database has no hall table yet (migration not run);
   * 'error': the halls could not be read, so they must not be edited.
   */
  status: 'ok' | 'missing' | 'error'
}

/** Never throws: pages stay usable without the hall when this fails. */
export async function loadHalls(
  supabase: SupabaseClient
): Promise<HallsResult> {
  const { data, error } = await supabase
    .from(HALLS_TABLE)
    .select('*')
    .order('sort_order')
    .order('created_at')
    .order('id')
  if (error || !data) {
    const missing = isMissingTable(error)
    if (error && !missing) console.error('Failed to load halls:', error.message)
    return { halls: [], status: missing ? 'missing' : 'error' }
  }
  return { halls: data.map(hallFromRow), status: 'ok' }
}

/** The halls' yearly ceremonies as custom events, for the events views. */
export async function loadCeremonyEvents(supabase: SupabaseClient) {
  return ceremonyEvents((await loadHalls(supabase)).halls)
}

/** Newest offerings of a hall. Never throws: none is a valid answer. */
export async function loadOfferings(
  supabase: SupabaseClient,
  hallId: string
): Promise<IncenseOffering[]> {
  const { data, error } = await supabase
    .from(OFFERINGS_TABLE)
    .select('id, user_id, offered_by, occasion, lit_at')
    .eq('hall_id', hallId)
    .order('lit_at', { ascending: false })
    .order('id')
    .limit(OFFERING_BOOK_SIZE)
  if (error || !data) {
    if (error) console.error('Failed to load offerings:', error.message)
    return []
  }
  return data.map(offeringFromRow)
}

export type HallPerson = {
  id: string
  full_name: string
  generation: number | null
  birth_year: number | null
  birth_month: number | null
  birth_day: number | null
  death_year: number | null
  death_month: number | null
  death_day: number | null
  death_lunar_year: number | null
  death_lunar_month: number | null
  death_lunar_day: number | null
  is_deceased: boolean
}

/** The members a hall points at that still exist, by id. Never throws. */
export async function loadHallPersons(
  supabase: SupabaseClient,
  hall: Pick<Hall, 'headPersonId' | 'keeperPersonId' | 'worshipped'>
): Promise<Map<string, HallPerson>> {
  const ids = [
    hall.headPersonId,
    hall.keeperPersonId,
    ...hall.worshipped.map((w) => w.personId)
  ].filter((id): id is string => !!id)
  const persons = new Map<string, HallPerson>()
  if (ids.length === 0) return persons
  const { data, error } = await supabase
    .from('persons')
    .select(`${EVENT_PERSON_COLUMNS}, generation`)
    .in('id', [...new Set(ids)])
  if (error) console.error('Failed to load hall members:', error.message)
  for (const row of (data ?? []) as unknown as HallPerson[])
    persons.set(row.id, row)
  return persons
}

/** Photos of the hall shown on its page. */
export const HALL_PHOTOS_SHOWN = 24

/**
 * The newest gallery photos marked as the hall's, signed. Never throws: a
 * database without the column, or a signing failure, shows no photos.
 */
export async function loadHallPhotos(
  supabase: SupabaseClient,
  hallId: string
): Promise<GalleryItem[]> {
  try {
    const { data, error } = await supabase
      .from('gallery_items')
      .select('*')
      .eq('hall_id', hallId)
      .order('event_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .order('id')
      .limit(HALL_PHOTOS_SHOWN)
    if (error) throw error
    const items = await signGalleryRows(supabase, (data ?? []) as GalleryItem[])
    return items.filter((item) => item.image_url)
  } catch (err) {
    console.error('Cannot load hall photos:', err)
    return []
  }
}

/** The member's own prayers, by offering id. Never throws. */
export async function loadMyPrayers(
  supabase: SupabaseClient
): Promise<Map<string, string>> {
  const prayers = new Map<string, string>()
  // Row-level security returns only the reader's own rows.
  const { data, error } = await supabase
    .from(PRAYERS_TABLE)
    .select('offering_id, prayer')
    .limit(OFFERING_BOOK_SIZE)
  if (error) console.error('Failed to load prayers:', error.message)
  for (const row of data ?? [])
    prayers.set(String(row.offering_id), String(row.prayer))
  return prayers
}
