/**
 * Who the reader last chose as "I am" on the kinship page, remembered on this
 * device. The app keeps several family trees in one browser storage, so the
 * memory is a short list of member ids, latest first: the first one that is
 * in the open tree is used, and an id of another tree or of a deleted member
 * is simply passed over.
 */
export const KINSHIP_ME_KEY = 'giapha-kinship-me'
/** The key of earlier versions: one id, whatever the tree. */
const LEGACY_KEY = 'kinship_p1'
const MAX_REMEMBERED = 8

export function parseRemembered(raw: string | null): string[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.filter((id): id is string => typeof id === 'string')
  } catch {
    return []
  }
}

/** The list with `id` in front, without repeats, cut to the last few. */
export function rememberId(list: string[], id: string): string[] {
  return [id, ...list.filter((other) => other !== id)].slice(0, MAX_REMEMBERED)
}

/** The latest remembered id that `exists` in the open family tree. */
export function pickRemembered(
  list: string[],
  exists: (id: string) => boolean
): string | null {
  return list.find(exists) ?? null
}

/** The stored text, unparsed: a stable snapshot for `useSyncExternalStore`. */
export function readKinshipMe(): string | null {
  try {
    const saved = localStorage.getItem(KINSHIP_ME_KEY)
    if (saved) return saved
    const legacy = localStorage.getItem(LEGACY_KEY)
    return legacy ? JSON.stringify([legacy]) : null
  } catch {
    return null
  }
}

export function writeKinshipMe(id: string) {
  try {
    const list = rememberId(parseRemembered(readKinshipMe()), id)
    localStorage.setItem(KINSHIP_ME_KEY, JSON.stringify(list))
  } catch (error) {
    console.warn('Could not remember the chosen member:', error)
  }
}
