'use client'

import {
  DownloadIcon,
  Trash2Icon,
  TriangleAlertIcon
} from '@homielab/vui-react/icons'
import { useId, useState } from 'react'

import { useModalA11y } from '@/hooks/useModalA11y'
import { openSource } from '@/lib/app/source'
import { removeTree, type Tree } from '@/lib/app/trees'
import { useI18n } from '@/lib/i18n/useI18n'
import { buildBackupArchive, exportBackup } from '@/services/backup'
import { noticeRole } from '@/utils/a11y'
import { formatIsoDay } from '@/utils/dateHelpers'
import { saveFile } from '@/utils/saveFile'

type Notice = { tone: 'success' | 'accent' | 'danger'; text: string }

/**
 * Asks before a family tree of this device is deleted for good, and offers to save its
 * full backup (the tree with its photos) first.
 */
export default function RemoveTreeDialog({
  tree,
  name,
  onClose,
  onRemoved
}: {
  tree: Tree
  /** The tree's name as the list shows it. */
  name: string
  onClose: () => void
  onRemoved: () => void
}) {
  const { t } = useI18n()
  const titleId = useId()
  const [busy, setBusy] = useState<'backup' | 'remove' | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const close = () => {
    if (!busy) onClose()
  }
  const dialogRef = useModalA11y(close)

  const backUp = async () => {
    setBusy('backup')
    setNotice(null)
    try {
      const { connector } = await openSource(tree.id)
      const data = await exportBackup(connector.gateway)
      const built = await buildBackupArchive(connector.files, data, () => {})
      const saved = await saveFile(
        built.archive,
        `giapha-backup-${formatIsoDay()}.zip`
      )
      if (!saved) return
      setNotice(
        built.missing.length > 0
          ? {
              tone: 'accent',
              text: t('treeRemoveBackupMissing', {
                count: built.missing.length
              })
            }
          : { tone: 'success', text: t('treeRemoveBackupSaved') }
      )
    } catch (error) {
      console.error('Backup before removing a tree failed:', error)
      setNotice({ tone: 'danger', text: t('treeRemoveBackupFailed') })
    } finally {
      setBusy(null)
    }
  }

  const remove = async () => {
    setBusy('remove')
    setNotice(null)
    try {
      await removeTree(tree.id)
      onRemoved()
    } catch (error) {
      console.error('Removing a tree failed:', error)
      setNotice({ tone: 'danger', text: t('treeRemoveFailed') })
      setBusy(null)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className='items-center justify-center p-4 outline-none open:flex'>
      <div
        className='absolute inset-0 cursor-pointer bg-scrim/60'
        onClick={close}
      />
      <div className='vui-dialog relative z-10 w-full max-w-md'>
        <div className='flex items-start gap-4'>
          <div className='mt-1 shrink-0 rounded-full bg-danger-soft p-3 text-danger'>
            <TriangleAlertIcon className='block size-6' aria-hidden='true' />
          </div>
          <div className='min-w-0'>
            <h2 id={titleId} className='vui-dialog-title break-words'>
              {t('treeRemoveTitle', { name })}
            </h2>
            <p className='mt-2 text-sm leading-relaxed text-ink-muted'>
              {t('treeRemoveText')}
            </p>
            <button
              type='button'
              onClick={backUp}
              disabled={busy !== null}
              className='vui-btn mt-4'
              data-variant='secondary'>
              {busy === 'backup' ? (
                <span
                  className='vui-spinner'
                  data-size='sm'
                  aria-hidden='true'
                />
              ) : (
                <DownloadIcon className='size-4' aria-hidden='true' />
              )}
              {busy === 'backup' ? t('processing') : t('treeRemoveBackup')}
            </button>
            {notice && (
              <p
                className='vui-alert mt-3'
                data-tone={notice.tone}
                role={noticeRole(
                  notice.tone === 'danger' ? 'error' : 'success'
                )}>
                {notice.text}
              </p>
            )}
          </div>
        </div>
        <div className='vui-dialog-actions'>
          <button
            type='button'
            onClick={close}
            disabled={busy !== null}
            data-autofocus
            className='vui-btn'
            data-variant='quiet'>
            {t('cancel')}
          </button>
          <button
            type='button'
            onClick={remove}
            disabled={busy !== null}
            className='vui-btn'
            data-variant='danger'>
            <Trash2Icon className='size-4' aria-hidden='true' />
            {busy === 'remove' ? t('processing') : t('treeRemoveConfirm')}
          </button>
        </div>
      </div>
    </dialog>
  )
}
