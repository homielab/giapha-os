'use client'

import { Printer } from 'lucide-react'

import { inShell, printPage } from '@/lib/app/shell'
import { useI18n } from '@/lib/i18n/useI18n'

interface PrintButtonProps {
  /** Document title while printing (browsers put it in the page header). */
  title?: string
  /** Button text; the member profile's by default. */
  label?: string
}

export default function PrintButton({ title, label }: PrintButtonProps) {
  const { t } = useI18n()

  const handlePrint = () => {
    const previous = document.title
    if (title) document.title = title
    window.addEventListener(
      'afterprint',
      () => {
        document.title = previous
      },
      { once: true }
    )
    // The desktop app's web view has no `window.print()`: the shell opens the dialog.
    if (inShell()) void printPage()
    else window.print()
  }

  return (
    <button
      type='button'
      onClick={handlePrint}
      className='vui-btn flex-1 sm:flex-none print:hidden'
      data-variant='secondary'>
      <Printer className='size-4' aria-hidden='true' />
      {label ?? t('printProfile')}
    </button>
  )
}
