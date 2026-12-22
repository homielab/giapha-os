/** localStorage key of the members last opened from the search. */
export const RECENT_MEMBERS_KEY = 'giapha-recent-members'
export const RECENT_MEMBERS_LIMIT = 5

/** Stored value → ids; anything malformed gives an empty list. */
export function parseRecentMembers(raw: string | null): string[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value
      .filter((id): id is string => typeof id === 'string')
      .slice(0, RECENT_MEMBERS_LIMIT)
  } catch {
    return []
  }
}

/** Newest first, no duplicates. */
export function withRecentMember(ids: string[], id: string): string[] {
  return [id, ...ids.filter((x) => x !== id)].slice(0, RECENT_MEMBERS_LIMIT)
}

export function readRecentMembers(): string[] {
  try {
    return parseRecentMembers(localStorage.getItem(RECENT_MEMBERS_KEY))
  } catch {
    return []
  }
}

/** Only ids are stored: names stay out of the browser's storage. */
export function rememberMember(id: string) {
  try {
    localStorage.setItem(
      RECENT_MEMBERS_KEY,
      JSON.stringify(withRecentMember(readRecentMembers(), id))
    )
  } catch {
    // Storage blocked: the list just stays empty.
  }
}

export function clearRecentMembers() {
  try {
    localStorage.removeItem(RECENT_MEMBERS_KEY)
  } catch {
    // Storage blocked: nothing was saved.
  }
}
