import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Reads a member's admin-only contact details. A person without any returns
 * `null`; a failed read throws, so callers never mistake "could not read" for
 * "nothing stored" (saving a form built from that would delete the row).
 */
export async function fetchPrivateDetails(
  supabase: SupabaseClient,
  personId: string
): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabase
    .from('person_details_private')
    .select('*')
    .eq('person_id', personId)
    .maybeSingle()
  if (error) throw error
  return data ?? null
}

/**
 * The member with the contact details added. Both rows have `created_at` and
 * `updated_at`: the member's stay, because saving compares `updated_at` to tell
 * whether someone else changed the member in the meantime.
 */
export function withPrivateDetails<T extends object>(
  person: T,
  details: Record<string, unknown> | null
): T {
  if (!details) return { ...person }
  const contact = { ...details }
  delete contact.created_at
  delete contact.updated_at
  return { ...person, ...contact }
}
