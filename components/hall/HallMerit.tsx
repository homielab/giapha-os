'use client'

import { Check, Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import qrcode from 'qrcode-generator'
import { useMemo, useState } from 'react'

import HallMeritDialog from '@/components/hall/HallMeritDialog'
import { PersonName } from '@/components/hall/HallSections'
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

/** Light modules around the code, which scanners need. */
const QUIET = 4

/** The QR code of a text as one SVG path, drawn here: no image service is asked. */
function qrPath(text: string): { size: number; path: string } {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  let path = ''
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++)
      if (qr.isDark(row, col)) path += `M${col + QUIET},${row + QUIET}h1v1h-1z`
  return { size: count + QUIET * 2, path }
}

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
      <button
        type='button'
        className='vui-btn shrink-0'
        data-variant='secondary'
        data-size='sm'
        aria-label={t('hallMeritCopy', { what: label })}
        onClick={() => void copy()}>
        {copied ? (
          <Check className='size-4' aria-hidden='true' />
        ) : (
          <Copy className='size-4' aria-hidden='true' />
        )}
        <span aria-live='polite' className={copied ? '' : 'sr-only'}>
          {copied ? t('hallMeritCopied') : ''}
        </span>
      </button>
    </div>
  )
}

/** The account contributions are sent to, as a VietQR code and as text to copy. */
function MeritAccountCard({ account }: { account: MeritAccount }) {
  const { t } = useI18n()
  const payload = vietQrPayload(account)
  const qr = useMemo(() => (payload ? qrPath(payload) : null), [payload])
  if (!qr) return null
  const bank = bankName(account.bin)
  const note = transferNote(account.note)
  return (
    <section className='vui-card mb-5 p-4 sm:p-6'>
      <h2 className='font-display text-xl font-semibold text-ink'>
        {t('hallMeritSend')}
      </h2>
      <div className='mt-4 flex flex-wrap items-start gap-6'>
        {/* Black on white whatever the theme: that is what scanners read. */}
        <svg
          role='img'
          aria-label={t('hallMeritQrAlt', { bank, account: account.account })}
          viewBox={`0 0 ${qr.size} ${qr.size}`}
          shapeRendering='crispEdges'
          className='size-48 shrink-0 rounded-md'>
          <rect width={qr.size} height={qr.size} fill='white' />
          <path d={qr.path} fill='black' />
        </svg>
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
    </section>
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
          <button
            type='button'
            className='vui-btn'
            data-variant='primary'
            onClick={() => setEditing('new')}>
            <Plus className='size-4' aria-hidden='true' />
            {t('hallMeritAdd')}
          </button>
        )}
      </div>
      {error && (
        <p role='alert' className='vui-alert mb-3 text-sm' data-tone='danger'>
          {error}
        </p>
      )}
      {unreadable ? (
        <p role='alert' className='vui-alert text-sm' data-tone='danger'>
          {t('hallMeritUnreadable')}
        </p>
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
              <ul className='vui-card mt-2 divide-y divide-line'>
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
                          <span className='vui-tag'>
                            {t('hallMeritAnonymous')}
                          </span>
                        )}
                      </p>
                      <p className='mt-0.5 text-sm text-ink-muted'>
                        {[
                          dayFormat.format(new Date(`${entry.day}T00:00:00Z`)),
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
                        <button
                          type='button'
                          className='vui-btn'
                          data-variant='secondary'
                          data-size='sm'
                          aria-label={t('hallMeritEditEntry', {
                            name: shownName(entry)
                          })}
                          onClick={() => setEditing(entry)}>
                          <Pencil className='size-4' aria-hidden='true' />
                        </button>
                        <button
                          type='button'
                          className='vui-btn'
                          data-variant='secondary'
                          data-size='sm'
                          aria-label={t('hallMeritDeleteEntry', {
                            name: shownName(entry)
                          })}
                          onClick={() => void remove(entry)}>
                          <Trash2 className='size-4' aria-hidden='true' />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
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
