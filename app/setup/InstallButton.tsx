'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { DatabaseIcon } from '@homielab/vui-react/icons'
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
      <Button
        icon={<DatabaseIcon className='block size-5' />}
        onClick={install}
        loading={installing}
        className='w-full'>
        {installing ? t('setupInstalling') : t('setupInstallButton')}
      </Button>
      {error && (
        <Alert tone='danger' live className='mt-2'>
          {error}
        </Alert>
      )}
    </div>
  )
}
