'use client'

import { DatabaseIcon } from '@homielab/vui-react/icons'
import { buttonProps } from '@homielab/vui-react/vui'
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
        aria-busy={installing || undefined}
        {...buttonProps()}
        className='vui-btn w-full'>
        {installing ? (
          <span className='vui-spinner' data-size='sm' aria-hidden='true' />
        ) : (
          <DatabaseIcon className='size-5' aria-hidden='true' />
        )}
        {installing ? t('setupInstalling') : t('setupInstallButton')}
      </button>
      {error && (
        <div role='alert' className='vui-alert mt-2' data-tone='danger'>
          <p className='vui-alert-text'>{error}</p>
        </div>
      )}
    </div>
  )
}
