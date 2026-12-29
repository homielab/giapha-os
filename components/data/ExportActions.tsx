'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger
} from '@homielab/vui-react/collapsible'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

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
  const [optionsOpen, setOptionsOpen] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  // The button goes away with the branch: focus moves to the picker it came from,
  // or to the message that stands in its place when the people could not be read.
  const clearBranch = () => {
    // Rendered at once: what is in a closed panel cannot take the focus.
    flushSync(() => {
      onRootChange(null)
      setOptionsOpen(true)
    })
    const picker = pickerRef.current?.querySelector<HTMLElement>(
      'button, input, select'
    )
    ;(picker ?? errorRef.current)?.focus()
  }
  return (
    <>
      <Button
        onClick={() => onExport('zip')}
        loading={isExporting}
        className='w-full'>
        {isExporting
          ? t('processingData')
          : t(rootId ? 'exportBranchZip' : 'exportZip')}
      </Button>

      {rootId && (
        <Alert tone='accent' live className='mt-3'>
          <div className='flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2'>
            <p className='text-sm'>
              {t('exportBranchChosen', { name: root?.full_name ?? '?' })}
            </p>
            <Button variant='secondary' size='sm' onClick={clearBranch}>
              {t('exportClearBranch')}
            </Button>
          </div>
        </Alert>
      )}

      <Collapsible
        open={optionsOpen}
        onOpenChange={setOptionsOpen}
        className='mt-1'>
        <CollapsibleTrigger className='text-sm'>
          {t('exportOptions')}
        </CollapsibleTrigger>
        {/* Not clipped, so opened at once: the picker's list hangs out of the panel */}
        <CollapsiblePanel
          hiddenUntilFound
          className='overflow-visible p-0 transition-none'>
          <div className='space-y-3 pt-1 pb-2'>
            {personsError ? (
              <Alert
                ref={errorRef}
                tabIndex={-1}
                tone='danger'
                live
                className='text-sm'>
                {t('exportPersonsLoadError', { error: personsError })}
              </Alert>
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
                <Button
                  key={format}
                  variant='secondary'
                  onClick={() => onExport(format)}
                  disabled={isExporting}
                  className='w-full'>
                  {t(label)}
                </Button>
              ))}
            </div>
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </>
  )
}
