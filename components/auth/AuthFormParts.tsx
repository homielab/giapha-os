'use client'

import {
  EyeIcon,
  EyeOffIcon,
  MailIcon,
  UserPlusIcon
} from '@homielab/vui-react/icons'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import { AnimatePresence, m } from 'framer-motion'
import { ReactNode, useState } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

/** A labelled field; a password field gets a button that shows what was typed. */
export function AuthField({
  id,
  label,
  icon,
  type,
  autoComplete,
  required,
  placeholder,
  value,
  onChange
}: {
  id: string
  label: string
  icon?: ReactNode
  type: string
  autoComplete?: string
  required?: boolean
  placeholder?: string
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useI18n()
  const [shown, setShown] = useState(false)
  const isPassword = type === 'password'
  const toggleLabel = t(shown ? 'hidePassword' : 'showPassword')
  return (
    <div className='vui-field'>
      <label htmlFor={id} className='vui-label'>
        {label}
      </label>
      <div className='group relative flex items-center'>
        {icon && (
          <span
            aria-hidden='true'
            className='pointer-events-none absolute left-3.5 size-5 text-ink-muted group-focus-within:text-primary'>
            {icon}
          </span>
        )}
        <input
          id={id}
          name={id}
          type={isPassword && shown ? 'text' : type}
          autoComplete={autoComplete}
          // A username is typed as it is: no capital first letter, no spelling fixes.
          autoCapitalize={autoComplete === 'username' ? 'none' : undefined}
          spellCheck={autoComplete === 'username' ? false : undefined}
          required={required}
          data-size='lg'
          className={cx(
            'vui-input w-full',
            Boolean(icon) && 'pl-11',
            isPassword && 'pr-12'
          )}
          // Shown as text, a password must not be corrected or capitalised.
          {...(isPassword && {
            autoCapitalize: 'none',
            autoCorrect: 'off',
            spellCheck: false
          })}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {isPassword && (
          <button
            type='button'
            onClick={() => setShown(!shown)}
            aria-label={toggleLabel}
            title={toggleLabel}
            aria-controls={id}
            {...buttonProps({ variant: 'quiet', iconOnly: true })}
            className='vui-btn absolute right-1'>
            {shown ? (
              <EyeOffIcon className='size-5' aria-hidden='true' />
            ) : (
              <EyeIcon className='size-5' aria-hidden='true' />
            )}
          </button>
        )}
      </div>
    </div>
  )
}

/**
 * Who signs in: a username or an e-mail, as plain text that password managers
 * fill. Signing up by oneself needs an e-mail.
 */
export function AccountField({
  isLogin,
  value,
  onChange
}: {
  isLogin: boolean
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useI18n()
  return (
    <AuthField
      id='email-address'
      {...(isLogin
        ? {
            label: t('usernameOrEmail'),
            type: 'text',
            autoComplete: 'username'
          }
        : {
            label: 'Email',
            type: 'email',
            autoComplete: 'email',
            placeholder: 'name@example.com'
          })}
      icon={<MailIcon className='block size-5' />}
      required
      value={value}
      onChange={onChange}
    />
  )
}

export function AuthAlerts({
  error,
  successMessage
}: {
  error: string | null
  successMessage: string | null
}) {
  return (
    <AnimatePresence>
      {error && (
        <m.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          role='alert'
          className='vui-alert'
          data-tone='danger'>
          <p className='vui-alert-text'>{error}</p>
        </m.div>
      )}

      {successMessage && (
        <m.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          role='status'
          aria-live='polite'
          className='vui-alert'
          data-tone='success'>
          <p className='vui-alert-text'>{successMessage}</p>
        </m.div>
      )}
    </AnimatePresence>
  )
}

/** After a Google or Facebook sign-in that failed: who can fix it, and how. */
export function SsoNotice({ show }: { show: boolean }) {
  const { t } = useI18n()
  if (!show) return null
  return (
    <m.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className='vui-alert'
      data-tone='info'>
      <p className='vui-alert-text'>{t('ssoError')}</p>
      <p className='vui-alert-text'>
        <a
          href={t('ssoGuideUrl')}
          target='_blank'
          rel='noopener noreferrer'
          className='vui-link font-medium'>
          {t('ssoGuide')}
        </a>
      </p>
    </m.div>
  )
}

export function DemoNotice({ show }: { show: boolean }) {
  const { t } = useI18n()
  if (!show) return null
  return (
    <m.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className='vui-alert mt-4 text-left'
      data-tone='info'>
      <p className='vui-alert-text'>{t('demoNotice')}</p>
    </m.div>
  )
}

export function AuthSubmitButton({
  loading,
  isLogin
}: {
  loading: boolean
  isLogin: boolean
}) {
  const { t } = useI18n()
  return (
    <button
      type='submit'
      disabled={loading}
      aria-busy={loading || undefined}
      {...buttonProps({ size: 'lg' })}
      className='vui-btn w-full'>
      {loading ? (
        <span className='flex items-center gap-2.5'>
          <span
            className='vui-spinner text-current'
            data-size='sm'
            aria-hidden='true'
          />
          {t('loading')}
        </span>
      ) : (
        <>
          {isLogin ? t('login') : t('createAccount')}
          {!isLogin && <UserPlusIcon className='size-4' aria-hidden='true' />}
        </>
      )}
    </button>
  )
}

export function AuthModeToggle({
  isLogin,
  isDemo,
  onToggle
}: {
  isLogin: boolean
  isDemo: boolean
  onToggle: (notice: string | null) => void
}) {
  const { t } = useI18n()
  return (
    <p className='text-center text-sm text-ink-muted'>
      {isLogin ? t('noAccount') : t('hasAccount')}{' '}
      <button
        type='button'
        onClick={() => {
          if (isLogin && isDemo) {
            onToggle(t('demoLoginNotice'))
            return
          }
          onToggle(null)
        }}
        className='vui-link cursor-pointer px-1 py-2 font-medium'>
        {isLogin ? t('signUp') : t('login')}
      </button>
    </p>
  )
}
