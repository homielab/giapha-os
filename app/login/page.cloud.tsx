'use client'

import { Card } from '@homielab/vui-react/card'
import {
  ArrowLeftIcon,
  InfoIcon,
  KeyRoundIcon
} from '@homielab/vui-react/icons'
import { Seal } from '@homielab/vui-react/seal'
import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import { AnimatePresence, m } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useSyncExternalStore } from 'react'

import config from '@/app/config'
import {
  AccountField,
  AuthAlerts,
  AuthField,
  AuthModeToggle,
  AuthSubmitButton,
  DemoNotice,
  SsoNotice
} from '@/components/auth/AuthFormParts'
import SsoButtons from '@/components/auth/SsoButtons'
import Footer from '@/components/layout/Footer'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import TextSizeControl from '@/components/ui/TextSizeControl'
import { browserAccounts } from '@/connectors/cloud/browserConnector'
import { useI18n } from '@/lib/i18n/useI18n'
import { arrivalNoticeKey, authErrorKey } from '@/utils/authErrors'
import { oauthRedirectTo, safeNextPath } from '@/utils/safeNextPath'

const quietLink = buttonProps({ variant: 'quiet' })

export default function LoginPage() {
  const { t } = useI18n()
  // Client-only value via useSyncExternalStore so SSR and client render
  // identically without an extra effect-driven render.
  const isDemo = useSyncExternalStore(
    () => () => {},
    () => window.location.hostname === config.demoDomain,
    () => false
  )
  // Until the user types, the demo site shows the demo account.
  const [emailInput, setEmail] = useState<string | null>(null)
  const [passwordInput, setPassword] = useState<string | null>(null)
  const email = emailInput ?? (isDemo ? 'giaphaos@homielab.com' : '')
  const password = passwordInput ?? (isDemo ? 'giaphaos' : '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Why a sign-in that left this page came back without a session (?error=),
  // shown until the next attempt. Read like `isDemo`, so the first render
  // matches the server's.
  const [attempted, setAttempted] = useState(false)
  const noticeKey = useSyncExternalStore(
    () => () => {},
    () => arrivalNoticeKey(window.location.search, attempted),
    () => null
  )
  const arrivalNotice = noticeKey ? t(noticeKey) : null

  const router = useRouter()
  const accounts = useMemo(() => browserAccounts(), [])

  const [isLogin, setIsLogin] = useState(true)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [confirmPassword, setConfirmPassword] = useState('')
  const [ssoError, setSsoError] = useState(false)
  // Fail closed: SSO is hidden until the deployment explicitly enables it.
  const ssoDisabled = process.env.NEXT_PUBLIC_DISABLE_SSO !== 'false'

  const handleOAuthLogin = async (provider: 'google' | 'facebook') => {
    setAttempted(true)
    if (isDemo) {
      setError(t('demoOAuthNotice'))
      return
    }

    setLoading(true)
    setError(null)
    setSuccessMessage(null)
    setSsoError(false)

    try {
      const { error } = await accounts.signInWith(
        provider,
        oauthRedirectTo(window.location.origin, nextPath())
      )

      if (error) {
        setSsoError(true)
        setError(
          t('oauthNotConfigured', {
            provider: provider === 'google' ? 'Google' : 'Facebook'
          })
        )
      }
    } finally {
      setLoading(false)
    }
  }

  // The page a shared link pointed to before the middleware sent the visitor
  // here (?next=), or /dashboard. Read on submit, so no Suspense boundary is
  // needed for useSearchParams.
  const nextPath = () =>
    safeNextPath(new URLSearchParams(window.location.search).get('next'))

  // Mails the administrators when this account still waits for approval (the
  // password sign-in and a sign-up without email confirmation skip
  // /auth/callback). A failure never blocks the sign-in.
  const notifyIfPending = () =>
    fetch('/api/account/pending', { method: 'POST' }).then(
      () => undefined,
      (err: unknown) => console.error(err)
    )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAttempted(true)
    setLoading(true)
    setError(null)
    setSuccessMessage(null)
    setSsoError(false)

    try {
      if (isLogin) {
        const { error } = await accounts.signIn(email, password)

        if (error) {
          setError(t(authErrorKey(error)))
        } else {
          await notifyIfPending()
          router.push(nextPath())
          router.refresh()
        }
      } else {
        if (password !== confirmPassword) {
          setError(t('passwordMismatch'))
          setLoading(false)
          return
        }

        // 1. Try to sign up
        const { signedIn, error } = await accounts.signUp(
          email,
          password,
          `${window.location.origin}/auth/callback`
        )

        if (error) {
          // Check if error is related to missing database schema/tables
          if (
            error.message.includes('relation') &&
            error.message.includes('does not exist')
          ) {
            router.push('/setup')
            return
          }

          setError(t(authErrorKey(error)))
        } else {
          if (signedIn) {
            await notifyIfPending()
            router.push(nextPath())
            router.refresh()
          } else {
            // Attempt to sign in immediately (catches auto-confirmed first admin)
            const retry = await accounts.signIn(email, password)

            if (retry.signedIn) {
              await notifyIfPending()
              router.push(nextPath())
              router.refresh()
            } else {
              setSuccessMessage(t('signupSuccess'))
              setIsLogin(true) // Switch back to login view
              setConfirmPassword('') // clear confirm password
              setPassword('') // clear password
            }
          }
        }
      }
    } catch (err) {
      setError(t('unexpectedError'))
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='relative flex min-h-screen flex-col overflow-hidden bg-canvas'>
      <header className='relative z-20 flex w-full flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-6'>
        <Link
          href='/'
          {...quietLink}
          className={cx(quietLink.className, 'shrink-0')}>
          <ArrowLeftIcon className='size-4' aria-hidden='true' />
          {t('home')}
        </Link>

        {/* Wraps under the back link when large text leaves no room beside it */}
        <div className='ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3'>
          <LanguageSwitcher />
          <TextSizeControl />
          <ThemeToggle
            data-size={undefined}
            toDarkLabel={t('themeToDark')}
            toLightLabel={t('themeToLight')}
          />
          <Link href='/about' {...quietLink} aria-label={t('about')}>
            <InfoIcon className='size-4' aria-hidden='true' />
            <span className='hidden sm:inline'>{t('about')}</span>
          </Link>
        </div>
      </header>

      <div className='relative z-10 flex w-full flex-1 items-center justify-center px-4 py-12'>
        <m.div
          className='w-full max-w-md'
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}>
          <Card role='none' className='*:block *:p-5 sm:*:p-10'>
            <div className='mb-8 text-center'>
              <Link href='/' className='mb-5 inline-flex rounded-md'>
                <Seal size='lg' label={config.siteName}>
                  {['Gia', 'Phả']}
                </Seal>
              </Link>
              <h1 className='font-display text-title font-semibold text-ink'>
                {isLogin ? t('login') : t('signUp')}
              </h1>
              <p className='mt-3 text-sm font-medium text-ink-muted'>
                {isLogin ? t('loginDescription') : t('signUpDescription')}
              </p>
              <DemoNotice show={isDemo} />
            </div>

            <form className='space-y-5' onSubmit={handleSubmit}>
              <div className='space-y-4'>
                <AccountField
                  isLogin={isLogin}
                  value={email}
                  onChange={setEmail}
                />

                <AuthField
                  id='password'
                  label={t('password')}
                  icon={<KeyRoundIcon className='block size-5' />}
                  type='password'
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  placeholder={t('passwordPlaceholder')}
                  value={password}
                  onChange={setPassword}
                />

                <AnimatePresence>
                  {!isLogin && (
                    <m.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.3 }}
                      className='relative mt-4'>
                      <AuthField
                        id='confirmPassword'
                        label={t('confirmPassword')}
                        icon={<KeyRoundIcon className='block size-5' />}
                        type='password'
                        autoComplete='new-password'
                        required={!isLogin}
                        placeholder={t('confirmPasswordPlaceholder')}
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                      />
                    </m.div>
                  )}
                </AnimatePresence>
              </div>

              <AuthAlerts
                error={error ?? arrivalNotice}
                successMessage={successMessage}
              />

              <SsoNotice show={ssoError} />

              <div className='flex flex-col gap-4 pt-4'>
                <AuthSubmitButton loading={loading} isLogin={isLogin} />

                {!ssoDisabled && (
                  <SsoButtons loading={loading} onOAuth={handleOAuthLogin} />
                )}

                <AuthModeToggle
                  isLogin={isLogin}
                  isDemo={isDemo}
                  onToggle={(notice) => {
                    setAttempted(true)
                    setIsLogin(!isLogin)
                    setError(notice)
                    setSuccessMessage(null)
                    setSsoError(false)
                  }}
                />
              </div>
            </form>
          </Card>
        </m.div>
      </div>

      <Footer className='mt-auto' />
    </div>
  )
}
