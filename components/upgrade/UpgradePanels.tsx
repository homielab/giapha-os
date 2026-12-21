'use client'

import { ArrowUpCircle, Loader2 } from 'lucide-react'
import Link from 'next/link'

import type { MigrationStatus } from '@/app/actions/migrations'
import { useI18n } from '@/lib/i18n/useI18n'

export function StatusCard({
  ok,
  icon,
  title,
  description,
  children
}: {
  ok: boolean
  icon: React.ReactNode
  title: string
  description: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section className='vui-alert' data-tone={ok ? 'success' : 'accent'}>
      <div className='flex min-w-0 items-start gap-3'>
        {icon}
        <div className='min-w-0'>
          <p className='text-sm font-medium text-ink-muted'>{title}</p>
          <h3 className='mt-1 text-base font-semibold text-ink'>
            {ok ? description : title}
          </h3>
          {children}
        </div>
      </div>
    </section>
  )
}

export function UnavailablePanel({ status }: { status: MigrationStatus }) {
  const { t } = useI18n()
  return (
    <section className='vui-alert' data-tone='accent'>
      <div>
        <h2 className='text-base font-semibold text-ink'>
          {t('migrationUnavailable')}
        </h2>
        <p className='mt-1 text-sm text-ink-muted'>
          {status.error || t('migrationConfigureRetry')}
        </p>
        {!status.configured && (
          <Link
            href='/setup'
            className='mt-3 inline-flex text-sm font-medium text-primary underline underline-offset-2'>
            {t('databaseSetupGuide')}
          </Link>
        )}
      </div>
    </section>
  )
}

export function SystemUpdatedPanel() {
  const { t } = useI18n()
  return (
    <section className='vui-alert' data-tone='success'>
      <div>
        <h2 className='text-base font-semibold text-ink'>
          {t('systemUpdated')}
        </h2>
        <p className='mt-1 text-sm text-ink-muted'>{t('systemSynced')}</p>
      </div>
    </section>
  )
}

export function SourceStatusCard({
  status,
  sourceNeedsUpdate
}: {
  status: MigrationStatus
  sourceNeedsUpdate: boolean
}) {
  const { t } = useI18n()
  const isCurrent = status.source.state === 'current'
  const sourceStatusLabel = isCurrent
    ? t('sourceUpdated')
    : status.source.state === 'outdated'
      ? t('sourceOutdated')
      : t('sourceUnknown')
  return (
    <section className='vui-alert' data-tone={isCurrent ? 'success' : 'accent'}>
      <div className='min-w-0'>
        <p className='text-sm font-medium text-ink-muted'>
          {t('sourceCodeLabel')}
        </p>
        <h3 className='mt-1 text-base font-semibold text-ink'>
          {sourceStatusLabel}
        </h3>
        <p className='mt-2 text-sm text-ink-muted'>
          {t('runningVersion')}{' '}
          <span className='font-mono text-ink'>
            {status.source.currentVersion || t('unknownVersion')}
          </span>{' '}
          · {t('latestVersion')}{' '}
          <span className='font-mono text-ink'>
            {status.source.latestVersion || t('unknownVersion')}
          </span>
        </p>
        {status.source.error && (
          <p className='mt-2 text-sm text-ink-muted'>{status.source.error}</p>
        )}
        {sourceNeedsUpdate && (
          <a
            href={status.source.readmeUrl}
            target='_blank'
            rel='noreferrer'
            className='mt-3 inline-flex text-sm font-medium text-primary underline underline-offset-2'>
            {t('sourceUpdateGuide')}
          </a>
        )}
      </div>
    </section>
  )
}

export function DatabaseStatusCard({ status }: { status: MigrationStatus }) {
  const { t } = useI18n()
  return (
    <section
      className='vui-alert'
      data-tone={status.databaseReachable ? 'success' : 'accent'}>
      <div className='min-w-0'>
        <p className='text-sm font-medium text-ink-muted'>{t('database')}</p>
        <h3 className='mt-1 text-base font-semibold text-ink'>
          {status.databaseReachable
            ? t('databaseConnected')
            : t('databaseUnavailable')}
        </h3>
        <p className='mt-2 text-sm text-ink-muted'>
          {status.databaseReachable
            ? t('databaseCanUpdate')
            : status.configured
              ? t('databaseRetryConnection')
              : t('databaseNeedsConfig')}
        </p>
      </div>
    </section>
  )
}

export function PendingMigrationsPanel({
  pendingMigrations,
  sourceNeedsUpdate,
  isRunning,
  isRefreshing,
  onRun
}: {
  pendingMigrations: MigrationStatus['migrations']
  sourceNeedsUpdate: boolean
  isRunning: boolean
  isRefreshing: boolean
  onRun: () => void
}) {
  const { t } = useI18n()
  return (
    <section className='rounded-lg border border-line bg-raised p-5 sm:p-6'>
      <div className='flex items-start gap-3'>
        <div className='rounded-lg bg-primary-soft p-2.5 text-primary'>
          <ArrowUpCircle className='size-5' aria-hidden='true' />
        </div>
        <div>
          <h2 className='text-base font-semibold text-ink'>
            {t('pendingChanges')}
          </h2>
          <p className='mt-1 text-sm text-ink-muted'>
            {t('pendingMigrations', { count: pendingMigrations.length })}
          </p>
        </div>
      </div>

      <div className='mt-5 divide-y divide-line rounded-lg border border-line'>
        {pendingMigrations.map((migration) => (
          <div
            key={migration.id}
            className='flex items-center justify-between gap-3 px-4 py-3'>
            <span className='min-w-0 truncate font-mono text-sm text-ink-muted'>
              {migration.file.split('/').pop()}
            </span>
            <span className='vui-tag shrink-0' data-tone='accent'>
              {t('notRun')}
            </span>
          </div>
        ))}
      </div>

      {sourceNeedsUpdate ? (
        <p className='vui-alert mt-4 text-sm' data-tone='accent'>
          {t('updateSourceFirst')}
        </p>
      ) : (
        <button
          type='button'
          onClick={onRun}
          disabled={isRunning || isRefreshing}
          className='vui-btn mt-5'
          data-variant='primary'>
          {isRunning ? (
            <Loader2 className='size-4 animate-spin' aria-hidden='true' />
          ) : (
            <ArrowUpCircle className='size-4' aria-hidden='true' />
          )}
          {isRunning ? t('upgrading') : t('applyChanges')}
        </button>
      )}
    </section>
  )
}
