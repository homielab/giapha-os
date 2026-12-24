import type { Connector } from '@/connectors'
import { personsRepository } from '@/repositories'
import { getAvatarStoragePath } from '@/utils/avatar'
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
