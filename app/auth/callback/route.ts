import { NextResponse } from 'next/server'

import { notifyAdminIfPending } from '@/connectors/cloud/approvalNotification'
import { signInWithCode } from '@/connectors/cloud/authCallback'
import { safeNextPath } from '@/utils/safeNextPath'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const authError = requestUrl.searchParams.get('error')

  if (authError) {
    return NextResponse.redirect(
      new URL('/login?error=auth_callback_failed', requestUrl.origin)
    )
  }

  if (code) {
    const session = await signInWithCode(code)

    if (!session) {
      return NextResponse.redirect(
        new URL('/login?error=auth_callback_failed', requestUrl.origin)
      )
    }

    if (session.user) {
      await notifyAdminIfPending(session.user, session.profile)
    }
  }

  // The page a shared link pointed to (?next= set by /login), same-site
  // dashboard pages only; otherwise /dashboard.
  const next = safeNextPath(requestUrl.searchParams.get('next'))
  return NextResponse.redirect(new URL(next, requestUrl.origin))
}
