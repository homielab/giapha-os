import { createCloudConnector } from '@/connectors/cloud'
import { createClient } from '@/utils/supabase/client'

/** The data source of the browser: Supabase, as the signed-in user. */
export function browserConnector() {
  return createCloudConnector(createClient())
}
