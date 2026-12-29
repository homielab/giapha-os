'use client'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@homielab/vui-react/dropdown-menu'
import { FileImageIcon, FileTextIcon } from '@homielab/vui-react/icons'
import { useState } from 'react'

import type { LazyPopupProps } from '@/components/layout/LazyPopup'
import { useI18n } from '@/lib/i18n/useI18n'
import type { ExportFormat } from '@/utils/exportFile'
import { PDF_PAGE_FORMATS, type PdfPageFormat } from '@/utils/pdfTiles'

/** The menu of `ExportButton`, on the page once its button was pressed. */
export default function ExportMenu({
  busy,
  pdfFormat,
  onExport,
  trigger
}: {
  /** An export is running: the menu stays closed. */
  busy: boolean
  pdfFormat: PdfPageFormat
  onExport: (format: ExportFormat) => void
} & LazyPopupProps) {
  const { t } = useI18n()
  const [showMenu, setShowMenu] = useState(true)
  return (
    <DropdownMenu
      modal={false}
      open={showMenu}
      onOpenChange={(open) => setShowMenu(open && !busy)}>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent align='end' sideOffset={8} className='w-64'>
        <DropdownMenuItem
          icon={<FileImageIcon className='block size-4' />}
          onClick={() => onExport('png')}>
          {t('saveAsImage')}
        </DropdownMenuItem>
        {PDF_PAGE_FORMATS.map((format) => (
          <DropdownMenuItem
            key={format}
            icon={<FileTextIcon className='block size-4' />}
            onClick={() => onExport(format)}
            className={pdfFormat === format ? 'text-primary' : undefined}>
            {format === 'single'
              ? t('saveAsPdf')
              : format === 'a4'
                ? t('saveAsPdfA4')
                : t('saveAsPdfA3')}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
