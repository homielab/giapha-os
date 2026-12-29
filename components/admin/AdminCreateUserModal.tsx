'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle
} from '@homielab/vui-react/dialog'
import { Input } from '@homielab/vui-react/input'
import { Select } from '@homielab/vui-react/select'
import { useRef, useState } from 'react'

import DiscardChangesDialog from '@/components/member/DiscardChangesDialog'
import { useDialogClose } from '@/hooks/useDialogClose'
import { useI18n } from '@/lib/i18n/useI18n'

interface AdminCreateUserModalProps {
  isCreating: boolean
  /** What is wrong with the username or e-mail typed, shown under its field. */
  nameError?: string | null
  /** Why the account was not created, when it is not about the name. */
  formError?: string | null
  onClose: () => void
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
}

export default function AdminCreateUserModal({
  isCreating,
  nameError,
  formError,
  onClose,
  onSubmit
}: AdminCreateUserModalProps) {
  const { t } = useI18n()
  const formRef = useRef<HTMLFormElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const [askDiscard, setAskDiscard] = useState(false)
  const requestClose = () => {
    if (isCreating) return
    const typed = new FormData(formRef.current ?? undefined)
    if (typed.get('email') || typed.get('password')) setAskDiscard(true)
    else onClose()
  }
  const onOpenChange = useDialogClose(true, requestClose)
  return (
    <Dialog open disablePointerDismissal onOpenChange={onOpenChange}>
      <DialogContent initialFocus={nameRef} className='max-w-md'>
        <DialogTitle>{t('adminCreateTitle')}</DialogTitle>

        <form ref={formRef} onSubmit={onSubmit} className='vui-dialog-body'>
          <div className='space-y-4'>
            <Input
              id='admin-create-email'
              label={t('usernameOrEmail')}
              hint={t('adminUsernameHint')}
              error={nameError ?? undefined}
              ref={nameRef}
              type='text'
              name='email'
              required
              autoComplete='off'
              autoCapitalize='none'
              spellCheck={false}
              placeholder='bactu'
            />
            <Input
              id='admin-create-password'
              label={t('password')}
              type='password'
              name='password'
              required
              minLength={8}
              placeholder={t('adminPasswordMinLength')}
            />
            <Select
              id='admin-create-role'
              label={t('adminRole')}
              name='role'
              defaultValue='member'>
              <option value='member'>{t('adminMemberRole')}</option>
              <option value='editor'>{t('adminEditorRole')}</option>
              <option value='admin'>{t('adminAdminRole')}</option>
            </Select>
            <Select
              id='admin-create-status'
              label={t('adminStatus')}
              name='is_active'
              defaultValue='true'>
              <option value='true'>{t('adminApproved')}</option>
              <option value='false'>{t('adminPending')}</option>
            </Select>
          </div>

          {formError && (
            <Alert tone='danger' live className='mt-4 text-sm'>
              {formError}
            </Alert>
          )}

          <DialogActions>
            <Button
              variant='secondary'
              disabled={isCreating}
              onClick={requestClose}>
              {t('adminCancel')}
            </Button>
            <Button type='submit' loading={isCreating}>
              {isCreating ? t('adminCreating') : t('adminCreateUser')}
            </Button>
          </DialogActions>
        </form>
        {askDiscard && (
          <DiscardChangesDialog
            onKeepEditing={() => setAskDiscard(false)}
            onDiscard={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
