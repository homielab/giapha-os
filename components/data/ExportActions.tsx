'use client'

import { useRef } from 'react'

import PersonSelector from '@/components/member/PersonSelector'
import type { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

export type ExportFormat = 'zip' | 'json' | 'gedcom' | 'csv'

const OTHER_FORMATS = [
  ['json', 'exportJson'],
  ['gedcom', 'exportGedcom'],
  ['csv', 'exportCsv']
] as const

interface ExportActionsProps {
  isExporting: boolean
  onExport: (format: ExportFormat) => void
  persons: Person[]
  personsError: string | null
  /** The person whose branch is exported; null for the whole tree. */
  rootId: string | null
  onRootChange: (id: string | null) => void
}

/**
 * The full backup as the one main button; the other formats and the export of
 * one branch are closed by default. A chosen branch is named beside the main
 * button, so nobody takes a branch for a full backup.
 */
export default function ExportActions({
  isExporting,
  onExport,
  persons,
  personsError,
  rootId,
  onRootChange
}: ExportActionsProps) {
  const { t } = useI18n()
  const root = rootId ? persons.find((person) => person.id === rootId) : null
  const optionsRef = useRef<HTMLDetailsElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  // The button goes away with the branch: focus moves to the picker it came from,
  // or to the message that stands in its place when the people could not be read.
  const clearBranch = () => {
    onRootChange(null)
    if (optionsRef.current) optionsRef.current.open = true
    const picker = pickerRef.current?.querySelector<HTMLElement>(
      'button, input, select'
    )
    ;(picker ?? errorRef.current)?.focus()
  }
  return (
    <>
      <button
        type='button'
        onClick={() => onExport('zip')}
        disabled={isExporting}
        className='vui-btn w-full'
        data-variant='primary'>
        {isExporting
          ? t('processingData')
          : t(rootId ? 'exportBranchZip' : 'exportZip')}
      </button>

      {rootId && (
        <div role='status' className='vui-alert mt-3' data-tone='accent'>
          <div className='flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2'>
            <p className='text-sm'>
              {t('exportBranchChosen', { name: root?.full_name ?? '?' })}
            </p>
            <button
              type='button'
              onClick={clearBranch}
              className='vui-btn'
              data-variant='secondary'
              data-size='sm'>
              {t('exportClearBranch')}
            </button>
          </div>
        </div>
      )}

      <details ref={optionsRef} className='vui-collapsible mt-1'>
        <summary className='vui-collapsible-trigger text-sm'>
          {t('exportOptions')}
        </summary>
        <div className='space-y-3 pt-1 pb-2'>
          {personsError ? (
            <div
              ref={errorRef}
              tabIndex={-1}
              role='alert'
              className='vui-alert'
              data-tone='danger'>
              <p className='vui-alert-text text-sm'>
                {t('exportPersonsLoadError', { error: personsError })}
              </p>
            </div>
          ) : (
            <div ref={pickerRef}>
              <PersonSelector
                persons={persons}
                selectedId={rootId}
                onSelect={onRootChange}
                label={t('exportBranch')}
                className='w-full'
                showAllOption={true}
                allOptionLabel={t('allData')}
              />
            </div>
          )}
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
            {OTHER_FORMATS.map(([format, label]) => (
              <button
                key={format}
                type='button'
                onClick={() => onExport(format)}
                disabled={isExporting}
                className='vui-btn w-full'
                data-variant='secondary'>
                {t(label)}
              </button>
            ))}
          </div>
        </div>
      </details>
    </>
  )
}
