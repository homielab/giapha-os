'use client'

import { useEffect, useRef, useState } from 'react'

import config from '@/app/config'
import type { Accounts } from '@/connectors'
import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  GUEST_USERNAME,
  MIN_PASSWORD_LENGTH,
  setGuestAccount
} from '@/services/accounts'
import { noticeAria } from '@/utils/a11y'

type Loaded = { enabled: boolean } | 'failed'

interface Notice {
  type: 'success' | 'error' | 'info'
  key: TranslationKey
}

/**
 * The one account relatives share to look without an account each: off until an
 * administrator turns it on with a password of their choice. What it may do is the
 * database's rule; a database from before it shows nothing here.
 */
export default function GuestAccountCard({ accounts }: { accounts: Accounts }) {
  const { t } = useI18n()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let current = true
    accounts.guest().then(
      (state) => current && setLoaded(state),
      (error: unknown) => {
        console.error('Cannot read the guest account:', error)
        if (current) setLoaded('failed')
      }
    )
    return () => {
      current = false
    }
  }, [accounts])

  if (!loaded) return null

  const enabled = loaded !== 'failed' && loaded.enabled

  const run = async (turnOn: boolean, done: TranslationKey) => {
    if (window.location.hostname === config.demoDomain) {
      setNotice({ type: 'info', key: 'adminDemoNotice' })
      return
    }
    const input = passwordRef.current
    setBusy(true)
    const result = await setGuestAccount(accounts, turnOn, input?.value)
    setBusy(false)
    if (result.error) {
      setNotice({ type: 'error', key: result.error })
      return
    }
    if (input) input.value = ''
    setLoaded({ enabled: turnOn })
    setNotice({ type: 'success', key: done })
    // The button that was pressed is gone when the account goes off.
    if (!turnOn) input?.focus()
  }

  return (
    <section aria-labelledby='guest-account-title'>
      <h2
        id='guest-account-title'
        className='mb-3 font-display text-heading font-semibold text-ink'>
        {t('guestTitle')}
      </h2>
      <div className='vui-card space-y-4 p-4 sm:p-5'>
        <div className='max-w-prose space-y-2 text-sm text-ink-muted'>
          <p>{t('guestIntro')}</p>
          <p>{t('guestShareNote')}</p>
        </div>

        {loaded === 'failed' ? (
          <p role='alert' className='vui-alert text-sm' data-tone='danger'>
            {t('guestLoadError')}
          </p>
        ) : (
          <form
            className='space-y-4'
            onSubmit={(event) => {
              event.preventDefault()
              run(true, enabled ? 'guestPasswordChanged' : 'guestTurnedOn')
            }}>
            <p className='font-medium text-ink'>
              {enabled
                ? t('guestStateOn', { name: GUEST_USERNAME })
                : t('guestStateOff')}
            </p>

            <div className='vui-field max-w-sm'>
              <label htmlFor='guest-password' className='vui-label'>
                {enabled ? t('guestNewPasswordLabel') : t('guestPasswordLabel')}
              </label>
              <input
                ref={passwordRef}
                id='guest-password'
                type='text'
                name='guest-password'
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete='off'
                autoCapitalize='none'
                spellCheck={false}
                aria-describedby='guest-password-hint'
                className='vui-input w-full'
              />
              <p id='guest-password-hint' className='vui-hint'>
                {t('guestPasswordHint')}
              </p>
            </div>

            <div className='flex flex-wrap gap-3'>
              <button
                type='submit'
                disabled={busy}
                className='vui-btn'
                data-variant={enabled ? 'secondary' : 'primary'}>
                {enabled ? t('guestChangePassword') : t('guestTurnOn')}
              </button>
              {enabled && (
                <button
                  type='button'
                  disabled={busy}
                  onClick={() => run(false, 'guestTurnedOff')}
                  className='vui-btn'
                  data-variant='secondary'>
                  {t('guestTurnOff')}
                </button>
              )}
            </div>
          </form>
        )}

        {notice && (
          <p
            {...noticeAria(notice.type)}
            className='vui-alert text-sm'
            data-tone={notice.type === 'error' ? 'danger' : notice.type}>
            {t(notice.key, { name: GUEST_USERNAME })}
          </p>
        )}
      </div>
    </section>
  )
}
