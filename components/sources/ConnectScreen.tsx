'use client'

import { ArrowLeftIcon, CloudIcon, GlobeIcon } from '@homielab/vui-react/icons'
import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import { buttonProps } from '@homielab/vui-react/vui'
import Link from 'next/link'
import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent
} from 'react'

import { AuthField } from '@/components/auth/AuthFormParts'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { schemaStatus, type SchemaStatus } from '@/core/schemaVersion'
import { cloudSourceFor, findCloudSource } from '@/lib/app/cloudSources'
import {
  dataHost,
  fetchSiteInfo,
  parseSiteAddress,
  type SiteInfo
} from '@/lib/app/siteInfo'
import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'

import ConnectLogin from './ConnectLogin'

const subscribe = () => () => {}

/** What the link to this page asks for: `?source=<id>` a kept site, `?site=<address>` a new one. */
function linked(search: string): { site: string | null; kept: boolean } {
  const params = new URLSearchParams(search)
  const source = params.get('source')
  const kept = source ? findCloudSource(source) : undefined
  return { site: kept?.site ?? params.get('site'), kept: Boolean(kept) }
}

/**
 * The app connecting to a family's own site. First the address; the site then says who it
 * is and where its data lives, shown before any password is typed; a site whose database
 * is too old for this app is refused there; then the sign-in.
 */
export default function ConnectScreen() {
  const { t } = useI18n()
  // Known in the browser only.
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => null
  )
  const [typed, setTyped] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [failure, setFailure] = useState<TranslationKey | null>(null)
  const [found, setFound] = useState<{
    info: SiteInfo
    status: SchemaStatus
  } | null>(null)
  const address = typed ?? (search === null ? '' : linked(search).site) ?? ''

  const check = useCallback(async (input: string) => {
    setFailure(null)
    const site = parseSiteAddress(input)
    if (!site) {
      setFailure('connectAddressInvalid')
      return
    }
    setChecking(true)
    const answer = await fetchSiteInfo(site)
    setChecking(false)
    if ('failure' in answer) {
      setFailure(
        answer.failure === 'unreachable'
          ? 'connectUnreachable'
          : 'connectNotASite'
      )
      return
    }
    setFound({
      info: answer.info,
      status: schemaStatus(answer.info.schemaVersion)
    })
  }, [])

  // A site this device already knows (signed out, or its session ended): no need to
  // press Continue again.
  useEffect(() => {
    if (search === null) return
    const { site, kept } = linked(search)
    if (!site || !kept) return
    let left = false
    void Promise.resolve().then(() => {
      if (!left) void check(site)
    })
    return () => {
      left = true
    }
  }, [search, check])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!checking) void check(address)
  }

  return (
    <div className='flex min-h-screen flex-col bg-canvas font-sans text-ink'>
      <header className='flex w-full items-center justify-between gap-3 px-4 pt-6 sm:px-6'>
        <Link
          href='/trees'
          {...buttonProps({ variant: 'quiet' })}
          className='vui-btn shrink-0'>
          <ArrowLeftIcon className='size-4' aria-hidden='true' />
          {t('myTreesTitle')}
        </Link>
        <div className='flex shrink-0 items-center gap-2 sm:gap-3'>
          <LanguageSwitcher />
          <ThemeToggle
            data-size={undefined}
            toDarkLabel={t('themeToDark')}
            toLightLabel={t('themeToLight')}
          />
        </div>
      </header>

      <main className='flex w-full flex-1 items-center justify-center px-4 py-10'>
        <div className='vui-card w-full max-w-md space-y-6 p-6 sm:p-8'>
          {!found ? (
            <form className='space-y-5' onSubmit={submit}>
              <div>
                <h1 className='flex items-center gap-2 font-display text-title font-semibold text-ink'>
                  <CloudIcon
                    className='size-6 text-primary'
                    aria-hidden='true'
                  />
                  {t('connectTitle')}
                </h1>
                <p className='mt-3 text-sm leading-relaxed text-ink-muted'>
                  {t('connectAddressHint')}
                </p>
              </div>
              <AuthField
                id='site-address'
                label={t('connectAddressLabel')}
                icon={<GlobeIcon className='block size-5' />}
                type='text'
                autoComplete='url'
                required
                placeholder={t('connectAddressPlaceholder')}
                value={address}
                onChange={setTyped}
              />
              {failure && (
                <p className='vui-alert' data-tone='danger' role='alert'>
                  {t(failure)}
                </p>
              )}
              <button
                type='submit'
                disabled={checking || !address.trim()}
                aria-busy={checking || undefined}
                {...buttonProps({ size: 'lg' })}
                className='vui-btn w-full'>
                {checking ? t('connectChecking') : t('connectContinue')}
              </button>
            </form>
          ) : (
            <>
              <div>
                <h1 className='font-display text-title font-semibold break-words text-ink'>
                  {found.info.name}
                </h1>
                <dl className='mt-4 space-y-3 text-sm'>
                  <div>
                    <dt className='text-ink-muted'>{t('connectSiteLabel')}</dt>
                    <dd className='font-medium break-all text-ink'>
                      {found.info.site}
                    </dd>
                  </div>
                  <div>
                    <dt className='text-ink-muted'>{t('connectDataLabel')}</dt>
                    <dd className='font-medium break-all text-ink'>
                      {dataHost(found.info)}
                    </dd>
                  </div>
                </dl>
              </div>

              {found.status === 'too_old' ? (
                <p className='vui-alert' data-tone='danger' role='alert'>
                  {t('connectTooOld')}
                </p>
              ) : (
                <>
                  {found.status === 'newer' && (
                    <p className='vui-alert' data-tone='warning' role='status'>
                      {t('connectNewer')}
                    </p>
                  )}
                  <p className='text-sm leading-relaxed text-ink-muted'>
                    {t('connectCheckHint')}
                  </p>
                  <ConnectLogin source={cloudSourceFor(found.info)} />
                </>
              )}

              <div className='flex flex-wrap gap-2'>
                {found.status === 'too_old' && (
                  <button
                    type='button'
                    disabled={checking}
                    onClick={() => void check(found.info.site)}
                    className='vui-btn'
                    data-variant='secondary'>
                    {checking ? t('connectChecking') : t('tryAgain')}
                  </button>
                )}
                <button
                  type='button'
                  onClick={() => {
                    setFound(null)
                    setTyped(found.info.site)
                  }}
                  className='vui-btn'
                  data-variant='quiet'>
                  {t('connectChangeAddress')}
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
