'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import {
  CheckIcon,
  CopyIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon
} from '@homielab/vui-react/icons'
import { Tag } from '@homielab/vui-react/tag'
import { useMemo, useState } from 'react'

import HallMeritDialog from '@/components/hall/HallMeritDialog'
import { PersonName } from '@/components/hall/HallSections'
import { QrCode } from '@/components/ui/QrCode'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { deleteMeritEntry } from '@/services/hall'
import {
  bankName,
  hasMeritAccount,
  meritYears,
  transferNote,
  vietQrPayload,
  type MeritAccount,
  type MeritEntry
} from '@/utils/hall'

function CopyRow({ label, value }: { label: string; value: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      // No clipboard here: the text is on the page to copy by hand.
    }
  }
  return (
    <div className='flex items-center justify-between gap-3 py-2'>
      <div className='min-w-0'>
        <dt className='text-xs text-ink-muted'>{label}</dt>
        <dd className='text-sm font-medium break-words text-ink select-all'>
          {value}
        </dd>
      </div>
      <Button
        variant='secondary'
        size='sm'
        icon={
          copied ? (
            <CheckIcon className='block size-4' />
          ) : (
            <CopyIcon className='block size-4' />
          )
        }
        className='shrink-0'
        aria-label={t('hallMeritCopy', { what: label })}
        onClick={() => void copy()}>
        <span aria-live='polite' className={copied ? '' : 'sr-only'}>
          {copied ? t('hallMeritCopied') : ''}
        </span>
      </Button>
    </div>
  )
}

/** The account contributions are sent to, as a VietQR code and as text to copy. */
function MeritAccountCard({ account }: { account: MeritAccount }) {
  const { t } = useI18n()
  const payload = vietQrPayload(account)
  if (!payload) return null
  const bank = bankName(account.bin)
  const note = transferNote(account.note)
  return (
    <Card role='none' className='mb-5 *:block *:p-4 sm:*:p-6'>
      <h2 className='font-display text-xl font-semibold text-ink'>
        {t('hallMeritSend')}
      </h2>
      <div className='mt-4 flex flex-wrap items-start gap-6'>
        <QrCode
          text={payload}
          label={t('hallMeritQrAlt', { bank, account: account.account })}
        />
        <div className='min-w-0 flex-1 basis-64'>
          <dl className='divide-y divide-line'>
            <CopyRow label={t('hallMeritBank')} value={bank} />
            <CopyRow
              label={t('hallMeritAccountNumber')}
              value={account.account}
            />
            {account.holder && (
              <CopyRow
                label={t('hallMeritAccountHolder')}
                value={account.holder}
              />
            )}
            {note && (
              <CopyRow label={t('hallMeritTransferNote')} value={note} />
            )}
          </dl>
          <p className='mt-3 text-sm text-ink-muted'>{t('hallMeritQrHint')}</p>
        </div>
      </div>
    </Card>
  )
}

/**
 * The merit book of a hall: where to send a contribution, and what was recorded, year by
 * year. Administrators record, edit and delete entries here.
 */
export default function HallMerit({
  hallId,
  account,
  entries,
  unreadable,
  linkable,
  isAdmin
}: {
  hallId: string
  account: MeritAccount
  entries: MeritEntry[]
  /** The book could not be read: say so, and take no new entry meanwhile. */
  unreadable: boolean
  /** Ids of the members that still exist: only their names link to a profile. */
  linkable: ReadonlySet<string>
  isAdmin: boolean
}) {
  const { t, locale } = useI18n()
  const { gateway } = useConnector()
  const [editing, setEditing] = useState<MeritEntry | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const years = useMemo(() => meritYears(entries), [entries])
  const tag = locale === 'vi' ? 'vi-VN' : 'en-GB'
  const money = new Intl.NumberFormat(tag, {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0
  })
  const dayFormat = new Intl.DateTimeFormat(tag, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  })
  const shownName = (entry: MeritEntry) => entry.name || t('hallMeritAnonymous')

  const remove = async (entry: MeritEntry) => {
    if (
      !window.confirm(t('hallMeritDeleteConfirm', { name: shownName(entry) }))
    )
      return
    setError(null)
    if (!(await deleteMeritEntry(gateway, entry.id)))
      setError(t('hallMeritDeleteFailed'))
  }

  return (
    <>
      {hasMeritAccount(account) && <MeritAccountCard account={account} />}
      <div className='mb-3 flex flex-wrap items-start justify-between gap-3'>
        <p className='min-w-0 flex-1 basis-72 text-sm text-ink-muted'>
          {t('hallMeritIntro')}
        </p>
        {isAdmin && !unreadable && (
          <Button
            icon={<PlusIcon className='block size-4' />}
            onClick={() => setEditing('new')}>
            {t('hallMeritAdd')}
          </Button>
        )}
      </div>
      {error && (
        <Alert tone='danger' live className='mb-3 text-sm'>
          {error}
        </Alert>
      )}
      {unreadable ? (
        <Alert tone='danger' live className='text-sm'>
          {t('hallMeritUnreadable')}
        </Alert>
      ) : years.length === 0 ? (
        <p className='text-sm text-ink-muted'>{t('hallMeritEmpty')}</p>
      ) : (
        <div className='space-y-5'>
          {years.map((year) => (
            <section key={year.year}>
              <h2 className='flex flex-wrap items-baseline justify-between gap-2 font-display text-lg font-semibold text-ink'>
                {t('hallMeritYear', { year: year.year })}
                <span className='text-sm font-medium text-ink-muted'>
                  {t('hallMeritYearTotal', { total: money.format(year.total) })}
                </span>
              </h2>
              <Card role='none' className='mt-2 *:block *:p-0'>
                <ul className='divide-y divide-line'>
                  {year.entries.map((entry) => (
                    <li
                      key={entry.id}
                      className='flex flex-wrap items-start gap-x-4 gap-y-2 p-4'>
                      <div className='min-w-0 flex-1 basis-56'>
                        <p className='flex flex-wrap items-center gap-2 text-sm font-medium break-words text-ink'>
                          {entry.name ? (
                            <PersonName
                              id={
                                entry.personId && linkable.has(entry.personId)
                                  ? entry.personId
                                  : null
                              }
                              name={entry.name}
                            />
                          ) : (
                            t('hallMeritAnonymous')
                          )}
                          {entry.anonymous && entry.name && (
                            <Tag>{t('hallMeritAnonymous')}</Tag>
                          )}
                        </p>
                        <p className='mt-0.5 text-sm text-ink-muted'>
                          {[
                            dayFormat.format(
                              new Date(`${entry.day}T00:00:00Z`)
                            ),
                            entry.purpose
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        {entry.note && (
                          <p className='mt-1 text-sm break-words whitespace-pre-line text-ink'>
                            {entry.note}
                          </p>
                        )}
                      </div>
                      <p className='text-sm font-semibold text-ink tabular-nums'>
                        {entry.amount > 0
                          ? money.format(entry.amount)
                          : t('hallMeritInKind')}
                      </p>
                      {isAdmin && (
                        <div className='flex gap-2'>
                          <Button
                            variant='secondary'
                            size='sm'
                            icon={<PencilIcon className='block size-4' />}
                            aria-label={t('hallMeritEditEntry', {
                              name: shownName(entry)
                            })}
                            onClick={() => setEditing(entry)}
                          />
                          <Button
                            variant='secondary'
                            size='sm'
                            icon={<Trash2Icon className='block size-4' />}
                            aria-label={t('hallMeritDeleteEntry', {
                              name: shownName(entry)
                            })}
                            onClick={() => void remove(entry)}
                          />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
      {editing && (
        <HallMeritDialog
          hallId={hallId}
          entry={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
