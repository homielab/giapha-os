'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import {
  EyeIcon,
  EyeOffIcon,
  MailIcon,
  UserPlusIcon
} from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'
import { Link as VuiLink } from '@homielab/vui-react/link'
import { cx } from '@homielab/vui-react/vui'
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
    <div className='group grid grid-cols-1 gap-y-1'>
      {icon && (
        <span
          aria-hidden='true'
          className='pointer-events-none z-10 col-start-1 row-start-2 ml-3.5 size-5 self-center text-ink-muted group-focus-within:text-primary'>
          {icon}
        </span>
      )}
      <Input
        id={id}
        name={id}
        label={label}
        type={isPassword && shown ? 'text' : type}
        autoComplete={autoComplete}
        // A username is typed as it is: no capital first letter, no spelling fixes.
        autoCapitalize={autoComplete === 'username' ? 'none' : undefined}
        spellCheck={autoComplete === 'username' ? false : undefined}
        required={required}
        size='lg'
        className={cx(
          'row-start-2',
          Boolean(icon) && 'pl-11',
          isPassword && 'pr-12'
        )}
        fieldClassName='contents *:col-start-1'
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
        <Button
          variant='quiet'
          icon={
            shown ? (
              <EyeOffIcon className='block size-5' />
            ) : (
              <EyeIcon className='block size-5' />
            )
          }
          onClick={() => setShown(!shown)}
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-controls={id}
          className='z-10 col-start-1 row-start-2 mr-1 self-center justify-self-end'
        />
      )}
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
          exit={{ opacity: 0, y: -10 }}>
          <Alert tone='danger' live>
            {error}
          </Alert>
        </m.div>
      )}

      {successMessage && (
        <m.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}>
          <Alert tone='success' live>
            {successMessage}
          </Alert>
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
    <m.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
      <Alert>
        <p>{t('ssoError')}</p>
        <p className='mt-1'>
          <VuiLink
            href={t('ssoGuideUrl')}
            target='_blank'
            rel='noopener noreferrer'
            className='font-medium'>
            {t('ssoGuide')}
          </VuiLink>
        </p>
      </Alert>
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
      className='mt-4 text-left'>
      <Alert>{t('demoNotice')}</Alert>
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
    <Button type='submit' size='lg' loading={loading} className='w-full'>
      {loading ? (
        t('loading')
      ) : (
        <>
          {isLogin ? t('login') : t('createAccount')}
          {!isLogin && <UserPlusIcon className='size-4' aria-hidden='true' />}
        </>
      )}
    </Button>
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
      <VuiLink
        render={<button type='button' />}
        onClick={() => {
          if (isLogin && isDemo) {
            onToggle(t('demoLoginNotice'))
            return
          }
          onToggle(null)
        }}
        className='cursor-pointer px-1 py-2 font-medium'>
        {isLogin ? t('signUp') : t('login')}
      </VuiLink>
    </p>
  )
}
