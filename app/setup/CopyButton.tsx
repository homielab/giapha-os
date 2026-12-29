'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { CheckIcon, ClipboardCopyIcon } from '@homielab/vui-react/icons'
import { useState } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

export default function CopyButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { t } = useI18n()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy text: ', err)
      setError(t('copyError'))
      setTimeout(() => setError(null), 3000)
    }
  }

  return (
    <div className='w-full'>
      <Button variant='secondary' onClick={handleCopy} className='w-full'>
        {copied ? (
          <>
            <CheckIcon className='size-5 text-success' aria-hidden='true' />
            {t('copySuccess')}
          </>
        ) : (
          <>
            <ClipboardCopyIcon className='size-5' aria-hidden='true' />
            {t('copyAllSql')}
          </>
        )}
      </Button>
      {error && (
        <Alert tone='danger' live className='mt-2'>
          {error}
        </Alert>
      )}
    </div>
  )
}
