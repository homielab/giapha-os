import { createCloudConnector } from '@/connectors/cloud'
import { getSupabase } from '@/utils/supabase/queries'

/** The data source of the current request: Supabase, as the signed-in user. */
export async function getConnector() {
  return createCloudConnector(await getSupabase())
}

/** Its tables only. */
export async function getGateway() {
  return (await getConnector()).gateway
}
