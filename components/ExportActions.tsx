'use client'

import { useI18n } from '@/lib/i18n/useI18n'

export type ExportFormat = 'zip' | 'json' | 'gedcom' | 'csv'

export default function ExportActions({
  isExporting,
  onExport
}: {
  isExporting: boolean
  onExport: (format: ExportFormat) => void
}) {
  const { t } = useI18n()
  return (
    <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
      <button
        onClick={() => onExport('zip')}
        disabled={isExporting}
        className='vui-btn w-full sm:col-span-3'
        data-variant='primary'>
        {isExporting ? t('processingData') : t('exportZip')}
      </button>
      <button
        onClick={() => onExport('json')}
        disabled={isExporting}
        className='vui-btn w-full'
        data-variant='secondary'>
        {isExporting ? t('processingData') : t('exportJson')}
      </button>
      <button
        onClick={() => onExport('gedcom')}
        disabled={isExporting}
        className='vui-btn w-full'
        data-variant='secondary'>
        {isExporting ? t('processingData') : t('exportGedcom')}
      </button>
      <button
        onClick={() => onExport('csv')}
        disabled={isExporting}
        className='vui-btn w-full'
        data-variant='secondary'>
        {isExporting ? t('processingData') : t('exportCsv')}
      </button>
    </div>
  )
}
