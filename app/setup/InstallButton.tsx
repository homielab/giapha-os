'use client'

import { Database, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { installDatabase } from '@/app/actions/migrations'
import { useI18n } from '@/lib/i18n/useI18n'

export default function InstallButton() {
  const { t } = useI18n()
  const router = useRouter()
  const [installing, setInstalling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const install = async () => {
    setInstalling(true)
    setError(null)
    try {
      const result = await installDatabase()
      if (result.success) {
        // The first account to sign up becomes the administrator.
        router.push('/login')
        return
      }
      setError(result.error)
    } catch (err) {
      console.error(err)
      setError(t('setupInstallError'))
    }
    setInstalling(false)
  }

  return (
    <div className='w-full'>
      <button
        type='button'
        onClick={install}
        disabled={installing}
        className='flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-6 py-3 font-medium text-canvas transition-colors hover:bg-ink disabled:opacity-60'>
        {installing ? (
          <Loader2 className='size-5 animate-spin' aria-hidden='true' />
        ) : (
          <Database className='size-5' aria-hidden='true' />
        )}
        {installing ? t('setupInstalling') : t('setupInstallButton')}
      </button>
      {error && (
        <p
          role='alert'
          className='mt-2 rounded-md border border-danger/30 bg-danger-soft p-2 text-sm text-danger'>
          {error}
        </p>
      )}
    </div>
  )
}
