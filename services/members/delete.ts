import {
  ConnectorError,
  MEMBER_HAS_RELATIONSHIPS,
  type Connector
} from '@/connectors'
import { getAvatarStoragePath } from '@/core/members/avatar'
import { personsRepository, relationshipsRepository } from '@/repositories'
import { PersonNotDeletedError } from '@/utils/writeErrors'

/**
 * Deletes a member: the row first, the avatar file second. A delete the user
 * may not do removes no row and raises no error, so zero rows throw
 * `PersonNotDeletedError` with the file left untouched. A failed file removal
 * after the row is gone only leaves an orphan file, so it is logged and
 * reported as `fileRemoved: false`. Only a path inside the `avatars` bucket
 * (see `getAvatarStoragePath`) is ever removed.
 */
export async function deleteMember(
  connector: Pick<Connector, 'gateway' | 'files'>,
  memberId: string
): Promise<{ fileRemoved: boolean }> {
  const persons = personsRepository(connector.gateway)
  const person = await persons.get(memberId, ['avatar_url'])

  if (!(await persons.remove(memberId))) throw new PersonNotDeletedError()

  const storagePath = getAvatarStoragePath(person?.avatar_url)
  if (!storagePath) return { fileRemoved: true }

  try {
    await connector.files.remove('avatars', [storagePath])
    return { fileRemoved: true }
  } catch (err) {
    console.error('Avatar file was not removed', storagePath, err)
    return { fileRemoved: false }
  }
}

/**
 * Deletes a member on the user's request. `has_relationships`: the member is still linked
 * to others (unlink them first), `refused`: the user may not delete it or it is gone
 * already; nothing was deleted in both cases. A failing data source rejects.
 *
 * The data source refuses a linked member by itself; the check before it is for a
 * database older than that rule, which would delete the links along with the member.
 */
export async function removeMember(
  connector: Pick<Connector, 'gateway' | 'files'>,
  memberId: string
): Promise<'deleted' | 'has_relationships' | 'refused'> {
  if (await relationshipsRepository(connector.gateway).existsFor(memberId))
    return 'has_relationships'
  try {
    await deleteMember(connector, memberId)
  } catch (err) {
    if (err instanceof PersonNotDeletedError) return 'refused'
    // A link added since the check.
    if (err instanceof ConnectorError && err.rule === MEMBER_HAS_RELATIONSHIPS)
      return 'has_relationships'
    throw err
  }
  return 'deleted'
}
