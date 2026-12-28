import { NextResponse } from 'next/server'

import {
  accountOfToken,
  APP_CORS_HEADERS,
  bearerToken
} from '@/connectors/cloud/appAccess'
import { notifyAdminIfPending } from '@/connectors/cloud/approvalNotification'
import { publicClient } from '@/connectors/cloud/publicClient'
import { getProfile, getUser } from '@/connectors/cloud/serverSession'
import { isSameOriginRequest } from '@/utils/sameOrigin'

// Posted after a password sign-in or a sign-up that returns a session (Supabase "Confirm
// email" off): those never pass through /auth/callback, so this is where the
// administrators hear about the account. It takes no input and does nothing for an active
// account or without one. Answers 204 whatever happened, so the caller learns nothing and
// a failure never blocks the sign-in.
//
// Two callers. The site's own login page: the account is the one of the session cookie,
// and a request from another site is refused. The app, which has no cookie here: it sends
// the access token Supabase gave it (`Authorization: Bearer`), the auth server checks the
// token, and the account is the token's. A page of another site cannot make a visitor's
// browser send that header, so this path is open to any origin.
export async function POST(request: Request) {
  const token = bearerToken(request)
  if (!token && !isSameOriginRequest(request)) {
    return new NextResponse(null, { status: 403 })
  }
  try {
    if (token) {
      const account = await accountOfToken(token, publicClient(token))
      if (account) await notifyAdminIfPending(account.user, account.profile)
    } else {
      const [user, profile] = await Promise.all([getUser(), getProfile()])
      await notifyAdminIfPending(user, profile)
    }
  } catch (error) {
    console.error('Cannot notify administrators of a pending account:', error)
  }
  return new NextResponse(null, {
    status: 204,
    headers: { ...(token ? APP_CORS_HEADERS : {}), 'Cache-Control': 'no-store' }
  })
}

// The browser asks first before it sends `Authorization` from another origin.
export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: APP_CORS_HEADERS })
}
