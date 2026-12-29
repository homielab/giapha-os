'use client'

import { LogOutIcon } from '@homielab/vui-react/icons'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useSignedOutPage } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { memberSearchCache } from '@/utils/memberSearchCache'
import { clearRecentMembers } from '@/utils/recentMembers'

export default function LogoutButton({
  className = 'vui-menu-item'
}: {
  /** The menu's look unless the button stands on its own. */
  className?: string
}) {
  const router = useRouter()
  const signedOutPage = useSignedOutPage()
  const { accounts } = useConnector()
  const { t } = useI18n()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogout = async () => {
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

  // One user on the device: nothing to sign out of.
  if (!accounts) return null

  return (
    <>
      <button
        type='button'
        onClick={handleLogout}
        disabled={isLoggingOut}
        className={className}>
        <LogOutIcon className='size-4' aria-hidden='true' />
        {isLoggingOut ? t('processing') : t('logout')}
      </button>
      {error && (
        <p role='alert' className='px-3 pb-2 text-sm text-danger'>
          {error}
        </p>
      )}
    </>
  )
}
