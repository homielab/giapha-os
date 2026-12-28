'use client'

import { KeyRound, Mail } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

import {
  AuthAlerts,
  AuthField,
  AuthModeToggle,
  AuthSubmitButton
} from '@/components/auth/AuthFormParts'
import { notifyIfPending, openCloud } from '@/lib/app/cloudSource'
import { keepCloudSource, type CloudSource } from '@/lib/app/cloudSources'
import { chooseTree } from '@/lib/app/trees'
import { useI18n } from '@/lib/i18n/useI18n'
import { authErrorKey } from '@/utils/authErrors'

/**
 * Signs in to a family's site from the app, with email and password, or creates an
 * account there. The password goes to the site's own Supabase and is not kept; once
 * signed in the site joins "My family trees" and its dashboard opens.
 */
export default function ConnectLogin({ source }: { source: CloudSource }) {
  const { t } = useI18n()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!isLogin && password !== confirmPassword) {
      setError(t('passwordMismatch'))
      return
    }
    setLoading(true)
    setError(null)
    setSuccessMessage(null)
    try {
      const opened = await openCloud(source)
      const accounts = opened.connector.accounts
      if (!accounts) throw new Error('the source has no accounts')

      let result = isLogin
        ? await accounts.signIn(email, password)
        : // The confirmation email leads to the family's site, never to the app.
          await accounts.signUp(email, password, `${source.site}/auth/callback`)
      if (!isLogin && !result.error && !result.signedIn) {
        // The first account of a site is confirmed right away.
        const retry = await accounts.signIn(email, password)
        if (retry.signedIn) result = retry
      }

      if (result.error) {
        setError(t(authErrorKey(result.error)))
      } else if (result.signedIn) {
        keepCloudSource(source)
        await notifyIfPending(source, opened)
        chooseTree(source.id)
        router.push('/dashboard')
        return
      } else {
        setSuccessMessage(t('signupSuccess'))
        setIsLogin(true)
        setPassword('')
        setConfirmPassword('')
      }
    } catch (err) {
      console.error('Signing in to the family site failed:', err)
      setError(t('unexpectedError'))
    }
    setLoading(false)
  }

  return (
    <form className='space-y-5' onSubmit={handleSubmit}>
      <p className='text-sm text-ink-muted'>
        {isLogin ? t('connectLoginDescription') : t('connectSignUpDescription')}
      </p>
      <div className='space-y-4'>
        <AuthField
          id='email-address'
          label='Email'
          icon={<Mail className='size-5' />}
          type='email'
          autoComplete='email'
          required
          placeholder='name@example.com'
          value={email}
          onChange={setEmail}
        />
        <AuthField
          id='password'
          label={t('password')}
          icon={<KeyRound className='size-5' />}
          type='password'
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          required
          placeholder={t('passwordPlaceholder')}
          value={password}
          onChange={setPassword}
        />
        {!isLogin && (
          <AuthField
            id='confirmPassword'
            label={t('confirmPassword')}
            icon={<KeyRound className='size-5' />}
            type='password'
            autoComplete='new-password'
            required
            placeholder={t('confirmPasswordPlaceholder')}
            value={confirmPassword}
            onChange={setConfirmPassword}
          />
        )}
      </div>

      <AuthAlerts error={error} successMessage={successMessage} />

      <div className='flex flex-col gap-4 pt-2'>
        <AuthSubmitButton loading={loading} isLogin={isLogin} />
        <AuthModeToggle
          isLogin={isLogin}
          isDemo={false}
          onToggle={() => {
            setIsLogin(!isLogin)
            setError(null)
            setSuccessMessage(null)
          }}
        />
      </div>
    </form>
  )
}
