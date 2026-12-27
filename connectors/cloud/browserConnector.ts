import type { Accounts } from '../types'
import { createCloudAccounts } from './accounts'
import { createClient } from './client'
import { createCloudConnector } from './index'

/** The data source of the browser: Supabase, as the signed-in user. */
export function browserConnector() {
  return createCloudConnector(createClient())
}

/** Sign-in for the login page, which is shown before there is a session. */
export function browserAccounts(): Accounts {
  return createCloudAccounts(createClient())
}
