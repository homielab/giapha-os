'use client'

import { Button } from '@homielab/vui-react/button'
import { LogOutIcon } from '@homielab/vui-react/icons'
import { NavMenuItem } from '@homielab/vui-react/nav-menu'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useSignedOutPage } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { memberSearchCache } from '@/utils/memberSearchCache'
import { clearRecentMembers } from '@/utils/recentMembers'

function useLogout() {
  const router = useRouter()
  const signedOutPage = useSignedOutPage()
  const { accounts } = useConnector()
  const { t } = useI18n()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const logOut = async () => {
    setIsLoggingOut(true)
    setError(null)
    try {
      await accounts?.signOut()
      // The next account on this browser must not see this tree's names.
      memberSearchCache.clear()
      clearRecentMembers()
      router.push(signedOutPage)
      router.refresh() // Refresh to clear any cached Server Component data
    } catch (err) {
      console.error('Sign out failed:', err)
      setError(t('logoutFailed'))
      setIsLoggingOut(false)
    }
  }

  return {
    // One user on the device: nothing to sign out of.
    canLogOut: accounts !== null,
    logOut,
    isLoggingOut,
    label: isLoggingOut ? t('processing') : t('logout'),
    error: error && (
      <p role='alert' className='px-3 pb-2 text-sm text-danger'>
        {error}
      </p>
    )
  }
}

/** Sign out as a button of its own. */
export default function LogoutButton() {
  const { canLogOut, logOut, isLoggingOut, label, error } = useLogout()
  if (!canLogOut) return null
  return (
    <>
      <Button
        variant='quiet'
        icon={<LogOutIcon className='block size-4' />}
        loading={isLoggingOut}
        onClick={logOut}>
        {label}
      </Button>
      {error}
    </>
  )
}

/** Sign out as the last item of a `NavMenuGroup`. */
export function LogoutMenuItem() {
  const { canLogOut, logOut, isLoggingOut, label, error } = useLogout()
  if (!canLogOut) return null
  return (
    <>
      <NavMenuItem
        render={
          <button type='button' disabled={isLoggingOut} onClick={logOut} />
        }
        icon={<LogOutIcon className='block size-4' />}
        className='text-start'>
        {label}
      </NavMenuItem>
      {error && <li>{error}</li>}
    </>
  )
}
