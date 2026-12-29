'use client'

import { PrinterIcon } from '@homielab/vui-react/icons'

import { useI18n } from '@/lib/i18n/useI18n'
import { printWithTitle } from '@/utils/printWithTitle'

interface PrintButtonProps {
  /** Document title while printing (browsers put it in the page header). */
  title?: string
  /** Button text; the member profile's by default. */
  label?: string
}

export default function PrintButton({ title, label }: PrintButtonProps) {
  const { t } = useI18n()

  return (
    <button
      type='button'
      onClick={() => printWithTitle(title)}
      className='vui-btn flex-1 sm:flex-none print:hidden'
      data-variant='secondary'>
      <PrinterIcon className='size-4' aria-hidden='true' />
      {label ?? t('printProfile')}
    </button>
  )
}
