import type { SiteInfo } from './siteInfo'
import { chooseTree, currentTree, store, stored } from './trees'

// The family sites this app is connected to. Only where each one is and what it is called
// is kept here; the data stays on the family's server, and the session of each source is
// kept by its own client (`connectors/cloud/sourceClient.ts`). No password is ever stored.

/** A family's own site the app is connected to. */
export interface CloudSource {
  /** `cloud-…`: never the id of a tree on this device, which has letters and digits only. */
  id: string
  /** The site's address (its origin). */
  site: string
  /** The site's name when it was last asked. */
  name: string
  supabaseUrl: string
  publishableKey: string
}

const SOURCES_KEY = 'cloudSources'
const ID_PREFIX = 'cloud-'

/** Whether an id of "the tree in use" names a connected site, not a tree on this device. */
export const isCloudSourceId = (id: string | null | undefined): id is string =>
  typeof id === 'string' && id.startsWith(ID_PREFIX)

const FIELDS = ['id', 'site', 'name', 'supabaseUrl', 'publishableKey'] as const

/** The stored list; anything unreadable is no source. */
export function parseCloudSources(text: string | null): CloudSource[] {
  try {
    const value: unknown = JSON.parse(text ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter(
      (source): source is CloudSource =>
        typeof source === 'object' &&
        source !== null &&
        FIELDS.every((field) => typeof source[field] === 'string') &&
        isCloudSourceId(source.id)
    )
  } catch {
    return []
  }
}

export const listCloudSources = (): CloudSource[] =>
  parseCloudSources(stored(SOURCES_KEY))

export const findCloudSource = (id: string): CloudSource | undefined =>
  listCloudSources().find((source) => source.id === id)

/**
 * The source of a site as it answers now: the one already kept for that address, with the
 * new answer, or a new one. Not stored yet (`keepCloudSource`).
 */
export function cloudSourceFor(
  info: SiteInfo,
  known: readonly CloudSource[] = listCloudSources(),
  newId: () => string = () => crypto.randomUUID().replaceAll('-', '')
): CloudSource {
  const id =
    known.find((source) => source.site === info.site)?.id ??
    `${ID_PREFIX}${newId()}`
  return {
    id,
    site: info.site,
    name: info.name,
    supabaseUrl: info.supabaseUrl,
    publishableKey: info.publishableKey
  }
}

/** Keeps a source in "My family trees", in place of what was kept for the same site. */
export function keepCloudSource(source: CloudSource) {
  const others = listCloudSources().filter(
    (kept) => kept.id !== source.id && kept.site !== source.site
  )
  store(SOURCES_KEY, JSON.stringify([...others, source]))
}

/** Forgets a source on this device. The family's data is untouched. */
export function dropCloudSource(id: string) {
  store(
    SOURCES_KEY,
    JSON.stringify(listCloudSources().filter((source) => source.id !== id))
  )
  if (currentTree() === id) chooseTree(null)
}
