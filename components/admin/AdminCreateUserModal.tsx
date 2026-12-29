'use client'

import { XIcon } from '@homielab/vui-react/icons'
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
        <button
          type='button'
          onClick={onClose}
          aria-label={t('close')}
          title={t('close')}
          className='vui-btn vui-dialog-close'
          data-variant='quiet'
          data-size='sm'
          data-icon>
          <XIcon className='size-4' aria-hidden='true' />
        </button>

        <form onSubmit={onSubmit} className='vui-dialog-body'>
          <div className='space-y-4'>
            <div
              className='vui-field'
              data-invalid={nameError ? '' : undefined}>
              <label htmlFor='admin-create-email' className='vui-label'>
                {t('usernameOrEmail')} <span className='vui-required'>*</span>
              </label>
              <input
                id='admin-create-email'
                data-autofocus
                type='text'
                name='email'
                required
                autoComplete='off'
                autoCapitalize='none'
                spellCheck={false}
                aria-invalid={nameError ? true : undefined}
                aria-describedby='admin-create-email-hint'
                className='vui-input w-full'
                placeholder='bactu'
              />
              {/* An invalid field draws its hint as the error. */}
              <p
                id='admin-create-email-hint'
                role={nameError ? 'alert' : undefined}
                className='vui-hint'>
                {nameError || t('adminUsernameHint')}
              </p>
            </div>

            <div className='vui-field'>
              <label htmlFor='admin-create-password' className='vui-label'>
                {t('password')} <span className='vui-required'>*</span>
              </label>
              <input
                id='admin-create-password'
                type='password'
                name='password'
                required
                minLength={8}
                className='vui-input w-full'
                placeholder={t('adminPasswordMinLength')}
              />
            </div>

            <div className='vui-field'>
              <label htmlFor='admin-create-role' className='vui-label'>
                {t('adminRole')}
              </label>
              <div className='vui-select-wrap'>
                <select
                  id='admin-create-role'
                  name='role'
                  className='vui-select'
                  defaultValue='member'>
                  <option value='member'>{t('adminMemberRole')}</option>
                  <option value='editor'>{t('adminEditorRole')}</option>
                  <option value='admin'>{t('adminAdminRole')}</option>
                </select>
              </div>
            </div>

            <div className='vui-field'>
              <label htmlFor='admin-create-status' className='vui-label'>
                {t('adminStatus')}
              </label>
              <div className='vui-select-wrap'>
                <select
                  id='admin-create-status'
                  name='is_active'
                  className='vui-select'
                  defaultValue='true'>
                  <option value='true'>{t('adminApproved')}</option>
                  <option value='false'>{t('adminPending')}</option>
                </select>
              </div>
            </div>
          </div>

          <div className='vui-dialog-actions'>
            <button
              type='button'
              onClick={onClose}
              className='vui-btn'
              data-variant='secondary'>
              {t('adminCancel')}
            </button>
            <button
              type='submit'
              disabled={isCreating}
              className='vui-btn'
              data-variant='primary'>
              {isCreating ? t('adminCreating') : t('adminCreateUser')}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
