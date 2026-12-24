import type { SupabaseClient } from '@supabase/supabase-js'

import type { FileStore } from '../types'
import { toConnectorError } from './errors'

/** Files in Supabase Storage, as the signed-in user. */
export function createCloudFiles(client: SupabaseClient): FileStore {
  return {
    async upload(bucket, path, file, { contentType }) {
      const { error } = await client.storage
        .from(bucket)
        .upload(path, file, { upsert: true, contentType })
      if (error) throw toConnectorError(error)
    },
    async remove(bucket, paths) {
      const { error } = await client.storage.from(bucket).remove([...paths])
      if (error) throw toConnectorError(error)
    }
  }
}
