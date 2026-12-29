'use client'

import { Button } from '@homielab/vui-react/button'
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
    <Button
      variant='secondary'
      onClick={() => printWithTitle(title)}
      className='flex-1 sm:flex-none print:hidden'>
      <PrinterIcon className='size-4' aria-hidden='true' />
      {label ?? t('printProfile')}
    </Button>
  )
}
