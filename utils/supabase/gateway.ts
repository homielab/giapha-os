import { createCloudGateway } from '@/connectors/cloud'
import { getSupabase } from '@/utils/supabase/queries'

/** The data source of the current request: Supabase, as the signed-in user. */
export async function getGateway() {
  return createCloudGateway(await getSupabase())
}
