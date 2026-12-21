'use client'

import { AnimatePresence, m } from 'framer-motion'
import { UserPlus } from 'lucide-react'
import { ReactNode } from 'react'

import { buttonProps, cx } from '@/components/ui/vui'
import { useI18n } from '@/lib/i18n/useI18n'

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
          type={type}
          autoComplete={autoComplete}
          required={required}
          data-size='lg'
          className={cx('vui-input w-full', Boolean(icon) && 'pl-11')}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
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

export function SsoNotice({ show, text }: { show: boolean; text: string }) {
  const { t } = useI18n()
  if (!show) return null
  return (
    <m.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className='vui-alert'
      data-tone='info'>
      <p className='vui-alert-text'>{text}</p>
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
          <svg
            className='-ml-1 h-4 w-4 animate-spin'
            aria-hidden='true'
            fill='none'
            viewBox='0 0 24 24'>
            <circle
              className='opacity-25'
              cx='12'
              cy='12'
              r='10'
              stroke='currentColor'
              strokeWidth='4'></circle>
            <path
              className='opacity-75'
              fill='currentColor'
              d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'></path>
          </svg>
          {t('loading')}
        </span>
      ) : (
        <>
          {isLogin ? t('login') : t('createAccount')}
          {!isLogin && <UserPlus className='size-4' aria-hidden='true' />}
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
    <button
      type='button'
      onClick={() => {
        if (isLogin && isDemo) {
          onToggle(t('demoLoginNotice'))
          return
        }
        onToggle(null)
      }}
      {...buttonProps({ variant: 'quiet', size: 'lg' })}
      className='vui-btn w-full'>
      {isLogin ? t('noAccount') : t('hasAccount')}
    </button>
  )
}
