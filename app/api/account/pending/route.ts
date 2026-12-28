import { NextResponse } from 'next/server'

import { notifyAdminIfPending } from '@/connectors/cloud/approvalNotification'
import { getProfile, getUser } from '@/connectors/cloud/serverSession'
import { isSameOriginRequest } from '@/utils/sameOrigin'

// Posted by the login page after a password sign-in or a sign-up that returns a
// session (Supabase "Confirm email" off): those never pass through
// /auth/callback, so this is where the administrators hear about the account.
// It takes no input: the account is the one of the session cookie, and it does
// nothing for an active account or without a session. Answers 204 whatever
// happened, so the page learns nothing and a failure never blocks the sign-in.
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return new NextResponse(null, { status: 403 })
  }
  try {
    const [user, profile] = await Promise.all([getUser(), getProfile()])
    await notifyAdminIfPending(user, profile)
  } catch (error) {
    console.error('Cannot notify administrators of a pending account:', error)
  }
  return new NextResponse(null, {
    status: 204,
    headers: { 'Cache-Control': 'no-store' }
  })
}
