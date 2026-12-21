'use client'

import { useId } from 'react'

import { useModalA11y } from '@/hooks/useModalA11y'
import { useI18n } from '@/lib/i18n/useI18n'

interface AdminCreateUserModalProps {
  isCreating: boolean
  onClose: () => void
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
}

export default function AdminCreateUserModal({
  isCreating,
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
      <div className='w-full max-w-md transform overflow-hidden rounded-lg bg-raised shadow-md transition-colors'>
        <div className='flex items-center justify-between border-b border-line px-6 py-5'>
          <h3
            id={titleId}
            className='font-display text-xl font-semibold text-ink'>
            {t('adminCreateTitle')}
          </h3>
          <button
            type='button'
            onClick={onClose}
            aria-label={t('close')}
            title={t('close')}
            className='vui-btn text-ink-muted'
            data-variant='quiet'
            data-icon>
            <svg
              className='size-5'
              aria-hidden='true'
              fill='none'
              viewBox='0 0 24 24'
              stroke='currentColor'>
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M6 18L18 6M6 6l12 12'
              />
            </svg>
          </button>
        </div>

        <form onSubmit={onSubmit} className='p-6'>
          <div className='space-y-4'>
            <div className='vui-field'>
              <label htmlFor='admin-create-email' className='vui-label'>
                {t('adminEmail')} <span className='vui-required'>*</span>
              </label>
              <input
                id='admin-create-email'
                data-autofocus
                type='email'
                name='email'
                required
                className='vui-input w-full'
                placeholder='email@example.com'
              />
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

          <div className='mt-8 flex justify-end gap-3 pt-2'>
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
