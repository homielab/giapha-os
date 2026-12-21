'use client'

import { Check, ClipboardCopy } from 'lucide-react'
import { useState } from 'react'

import { buttonProps } from '@/components/ui/vui'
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
      <button
        type='button'
        onClick={handleCopy}
        {...buttonProps({ variant: 'secondary' })}
        className='vui-btn w-full'>
        {copied ? (
          <>
            <Check className='size-5 text-success' aria-hidden='true' />
            {t('copySuccess')}
          </>
        ) : (
          <>
            <ClipboardCopy className='size-5' aria-hidden='true' />
            {t('copyAllSql')}
          </>
        )}
      </button>
      {error && (
        <div role='alert' className='vui-alert mt-2' data-tone='danger'>
          <p className='vui-alert-text'>{error}</p>
        </div>
      )}
    </div>
  )
}
