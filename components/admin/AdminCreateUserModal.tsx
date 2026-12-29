'use client'

import { Button } from '@homielab/vui-react/button'
import { XIcon } from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'
import { Select } from '@homielab/vui-react/select'
import { useId } from 'react'

import { useModalA11y } from '@/hooks/useModalA11y'
import { useI18n } from '@/lib/i18n/useI18n'

interface AdminCreateUserModalProps {
  isCreating: boolean
  /** What is wrong with the username or e-mail typed, shown under its field. */
  nameError?: string | null
  onClose: () => void
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
}

export default function AdminCreateUserModal({
  isCreating,
  nameError,
  onClose,
  onSubmit
}: AdminCreateUserModalProps) {
  const { t } = useI18n()
  const titleId = useId()
  const dialogRef = useModalA11y(onClose)
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className='items-center justify-center bg-scrim/60 p-4 transition-opacity duration-300 outline-none open:flex'>
      <div className='vui-dialog w-full max-w-md'>
        <h3 id={titleId} className='vui-dialog-title'>
          {t('adminCreateTitle')}
        </h3>
        <Button
          variant='quiet'
          size='sm'
          icon={<XIcon className='block size-4' />}
          onClick={onClose}
          aria-label={t('close')}
          title={t('close')}
          className='vui-dialog-close'
        />

        <form onSubmit={onSubmit} className='vui-dialog-body'>
          <div className='space-y-4'>
            <Input
              id='admin-create-email'
              label={t('usernameOrEmail')}
              hint={t('adminUsernameHint')}
              error={nameError ?? undefined}
              data-autofocus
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

          <div className='vui-dialog-actions'>
            <Button variant='secondary' onClick={onClose}>
              {t('adminCancel')}
            </Button>
            <Button type='submit' loading={isCreating}>
              {isCreating ? t('adminCreating') : t('adminCreateUser')}
            </Button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
