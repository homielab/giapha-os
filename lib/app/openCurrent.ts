import { schemaStatus } from '@/core/schemaVersion'

import { openCloud } from './cloudSource'
import {
  findCloudSource,
  isCloudSourceId,
  type CloudSource
} from './cloudSources'
import { openSource, type Source } from './source'
import { currentTree, listTrees } from './trees'

/**
 * What the dashboard opens: a tree of this device, a family's site with its signed-in
 * account, or nothing. `none`: no tree in use, or it is gone. `signIn`: the family's site
 * has nobody signed in on this device, or its database is too old for this app; its
 * connect screen says which.
 */
export type Opened =
  | { kind: 'local'; source: Source }
  | { kind: 'cloud'; source: Source; cloud: CloudSource }
  | { kind: 'signIn'; id: string }
  | { kind: 'none' }

/** Opens the family tree in use (`currentTree()`). */
export async function openCurrent(): Promise<Opened> {
  const tree = currentTree()
  if (!tree) return { kind: 'none' }

  if (isCloudSourceId(tree)) {
    const cloud = findCloudSource(tree)
    if (!cloud) return { kind: 'none' }
    const opened = await openCloud(cloud)
    // Asked from the family's server each time: a stored session is never trusted.
    const session = await opened.connector.session.current()
    if (!session) return { kind: 'signIn', id: cloud.id }
    if (schemaStatus(await opened.schemaVersion()) === 'too_old') {
      return { kind: 'signIn', id: cloud.id }
    }
    return {
      kind: 'cloud',
      source: { connector: opened.connector, session },
      cloud
    }
  }

  const known = (await listTrees()).some(({ id }) => id === tree)
  return known
    ? { kind: 'local', source: await openSource(tree) }
    : { kind: 'none' }
}

/** The connect screen of a family's site this device already knows. */
export const connectPage = (id: string) =>
  `/connect?source=${encodeURIComponent(id)}`
