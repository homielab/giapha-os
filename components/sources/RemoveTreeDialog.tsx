'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import {
  AlertDialog,
  AlertDialogActions,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle
} from '@homielab/vui-react/dialog'
import {
  DownloadIcon,
  Trash2Icon,
  TriangleAlertIcon
} from '@homielab/vui-react/icons'
import { useRef, useState } from 'react'

import { useDialogClose } from '@/hooks/useDialogClose'
import { openSource } from '@/lib/app/source'
import { removeTree, type Tree } from '@/lib/app/trees'
import { useI18n } from '@/lib/i18n/useI18n'
import { buildBackupArchive, exportBackup } from '@/services/backup'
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
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [busy, setBusy] = useState<'backup' | 'remove' | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const close = () => {
    if (!busy) onClose()
  }
  const onOpenChange = useDialogClose(true, close)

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
    <AlertDialog open onOpenChange={onOpenChange}>
      <AlertDialogContent initialFocus={cancelRef} className='max-w-md'>
        <div className='flex items-start gap-4'>
          <div className='mt-1 shrink-0 rounded-full bg-danger-soft p-3 text-danger'>
            <TriangleAlertIcon className='block size-6' aria-hidden='true' />
          </div>
          <div className='min-w-0'>
            <AlertDialogTitle className='break-words'>
              {t('treeRemoveTitle', { name })}
            </AlertDialogTitle>
            <AlertDialogDescription className='mt-2 text-sm leading-relaxed'>
              {t('treeRemoveText')}
            </AlertDialogDescription>
            <Button
              variant='secondary'
              icon={<DownloadIcon className='block size-4' />}
              onClick={backUp}
              loading={busy === 'backup'}
              disabled={busy === 'remove'}
              className='mt-4'>
              {busy === 'backup' ? t('processing') : t('treeRemoveBackup')}
            </Button>
            {notice && (
              <Alert tone={notice.tone} live className='mt-3'>
                {notice.text}
              </Alert>
            )}
          </div>
        </div>
        <AlertDialogActions>
          <Button
            ref={cancelRef}
            variant='quiet'
            onClick={close}
            disabled={busy !== null}>
            {t('cancel')}
          </Button>
          <Button
            variant='danger'
            icon={<Trash2Icon className='block size-4' />}
            onClick={remove}
            loading={busy === 'remove'}
            disabled={busy === 'backup'}>
            {busy === 'remove' ? t('processing') : t('treeRemoveConfirm')}
          </Button>
        </AlertDialogActions>
      </AlertDialogContent>
    </AlertDialog>
  )
}
