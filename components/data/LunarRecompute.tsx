'use client'

import { CalendarSyncIcon, TriangleAlertIcon } from '@homielab/vui-react/icons'
import { AnimatePresence, m } from 'framer-motion'
import { useState } from 'react'

import { DataRow } from '@/components/data/DataTool'
import ImportStatusMessage from '@/components/data/ImportStatusMessage'
import LunarRecomputeTable from '@/components/data/LunarRecomputeTable'
import {
  parseRecomputeIds,
  type LunarRecomputeRow
} from '@/core/lunar/lunarRecompute'
import { useModalA11y } from '@/hooks/useModalA11y'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { applyLunarRecompute, listLunarMismatches } from '@/services/members'

type Status = { type: 'success' | 'error'; message: string | undefined }

export default function LunarRecompute() {
  const { t } = useI18n()
  const { gateway } = useConnector()
  const [rows, setRows] = useState<LunarRecomputeRow[] | null>(null)
  // Nothing is selected by default: the admin decides row by row.
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [isChecking, setIsChecking] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [status, setStatus] = useState<Status | null>(null)

  // Esc closes the confirmation unless the changes are being written.
  const dialogRef = useModalA11y(() => {
    if (!isApplying) setShowConfirm(false)
  })

  // Reads only. A failed read rejects: the callers show it.
  const loadPreview = async () => {
    const found = await listLunarMismatches(gateway)
    setRows(found.sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi')))
    setSelected(new Set())
  }

  const handleCheck = async () => {
    setIsChecking(true)
    setStatus(null)
    try {
      await loadPreview()
    } catch {
      setStatus({ type: 'error', message: t('lunarRecomputeFailed') })
    } finally {
      setIsChecking(false)
    }
  }

  const handleApply = async () => {
    setIsApplying(true)
    setStatus(null)
    try {
      const ids = parseRecomputeIds([...selected])
      if (!ids) {
        setStatus({
          type: 'error',
          message: t('lunarRecomputeInvalidSelection')
        })
        return
      }
      // A member edited since the preview is skipped, not overwritten.
      const { updated, failed } = await applyLunarRecompute(gateway, ids)
      setStatus({
        type: failed > 0 ? 'error' : 'success',
        message: t('lunarRecomputeResult', {
          updated,
          skipped: ids.length - updated - failed,
          failed
        })
      })
      await loadPreview()
    } catch {
      setStatus({ type: 'error', message: t('lunarRecomputeFailed') })
    } finally {
      setIsApplying(false)
      setShowConfirm(false)
    }
  }

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    if (!rows) return
    setSelected((prev) =>
      prev.size === rows.length ? new Set() : new Set(rows.map((r) => r.id))
    )
  }

  const busy = isChecking || isApplying

  return (
    <DataRow
      icon={CalendarSyncIcon}
      title={t('lunarRecomputeTitle')}
      description={t('lunarRecomputeDescription')}
      details={[t('lunarRecomputeDetailWhy'), t('lunarRecomputeDetailHow')]}
      action={
        <button
          type='button'
          onClick={handleCheck}
          disabled={busy}
          aria-label={isChecking ? undefined : t('lunarRecomputeCheck')}
          className='vui-btn'
          data-variant='secondary'>
          {isChecking ? t('lunarRecomputeChecking') : t('dataToolCheck')}
        </button>
      }>
      {rows && (
        <div className='mt-4 space-y-3'>
          {rows.length === 0 ? (
            <p className='text-sm text-ink-muted'>{t('lunarRecomputeNone')}</p>
          ) : (
            <>
              <p className='text-sm text-ink-muted'>
                {t('lunarRecomputeFound', {
                  count: rows.length,
                  selected: selected.size
                })}
              </p>
              <div className='vui-alert' data-tone='accent'>
                <div className='space-y-1 text-sm'>
                  <p>{t('lunarRecomputeWarning')}</p>
                  <p className='font-medium'>{t('lunarRecomputeBackupHint')}</p>
                </div>
              </div>
              <LunarRecomputeTable
                rows={rows}
                selected={selected}
                disabled={busy}
                onToggle={toggle}
                onToggleAll={toggleAll}
              />
              <button
                onClick={() => setShowConfirm(true)}
                disabled={busy || selected.size === 0}
                className='vui-btn w-full sm:w-auto'
                data-variant='secondary'>
                {t('lunarRecomputeApply', { count: selected.size })}
              </button>
            </>
          )}
        </div>
      )}

      {status && (
        <div className='mt-4'>
          <ImportStatusMessage status={status} />
        </div>
      )}

      <AnimatePresence>
        {showConfirm && (
          <dialog
            ref={dialogRef}
            aria-labelledby='lunar-recompute-confirm-title'
            className='items-center justify-center p-4 outline-none open:flex'>
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className='absolute inset-0 cursor-pointer bg-scrim/60'
              onClick={() => !isApplying && setShowConfirm(false)}
            />
            <m.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className='vui-dialog z-10 w-full max-w-md'>
              <div className='mb-5 flex items-start gap-4'>
                <div className='mt-1 shrink-0 rounded-full bg-accent-soft p-3 text-accent'>
                  <TriangleAlertIcon
                    className='block size-6'
                    aria-hidden='true'
                  />
                </div>
                <div>
                  <h3
                    id='lunar-recompute-confirm-title'
                    className='vui-dialog-title'>
                    {t('lunarRecomputeConfirmTitle')}
                  </h3>
                  <p className='mt-2 text-sm leading-relaxed text-ink-muted'>
                    {t('lunarRecomputeConfirmText', { count: selected.size })}
                  </p>
                  <p className='mt-2 text-sm font-medium text-accent'>
                    {t('lunarRecomputeBackupHint')}
                  </p>
                </div>
              </div>
              <div className='vui-dialog-actions'>
                <button
                  type='button'
                  onClick={() => setShowConfirm(false)}
                  disabled={isApplying}
                  data-autofocus
                  className='vui-btn'
                  data-variant='secondary'>
                  {t('cancel')}
                </button>
                <button
                  type='button'
                  onClick={handleApply}
                  disabled={isApplying}
                  className='vui-btn'
                  data-variant='primary'>
                  {isApplying
                    ? t('lunarRecomputeApplying')
                    : t('lunarRecomputeConfirmContinue')}
                </button>
              </div>
            </m.div>
          </dialog>
        )}
      </AnimatePresence>
    </DataRow>
  )
}
