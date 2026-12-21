'use client'

import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  Loader2,
  ServerCog
} from 'lucide-react'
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
    <section
      className={`rounded-lg border p-5 ${
        ok
          ? 'border-success/30 bg-success-soft/70'
          : 'border-primary/30 bg-primary-soft/70'
      }`}>
      <div className='flex items-start gap-3'>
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
    <section className='rounded-lg border border-primary/30 bg-primary-soft/70 p-5 sm:p-6'>
      <div className='flex items-start gap-3'>
        <AlertTriangle className='mt-0.5 size-5 shrink-0 text-primary' />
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
              className='mt-3 inline-flex text-sm font-medium text-ink underline underline-offset-2 hover:text-primary'>
              {t('databaseSetupGuide')}
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}

export function SystemUpdatedPanel() {
  const { t } = useI18n()
  return (
    <section className='rounded-lg border border-success/30 bg-success-soft/70 p-5 sm:p-6'>
      <div className='flex items-start gap-3'>
        <CheckCircle2 className='mt-0.5 size-5 shrink-0 text-success' />
        <div>
          <h2 className='text-base font-semibold text-ink'>
            {t('systemUpdated')}
          </h2>
          <p className='mt-1 text-sm text-ink-muted'>{t('systemSynced')}</p>
        </div>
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
    <section
      className={`rounded-lg border p-5 ${
        isCurrent
          ? 'border-success/30 bg-success-soft/70'
          : 'border-primary/30 bg-primary-soft/70'
      }`}>
      <div className='flex items-start gap-3'>
        {isCurrent ? (
          <CheckCircle2 className='mt-0.5 size-5 shrink-0 text-success' />
        ) : (
          <AlertTriangle className='mt-0.5 size-5 shrink-0 text-primary' />
        )}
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
              className='mt-3 inline-flex text-sm font-medium text-ink underline underline-offset-2 hover:text-primary'>
              {t('sourceUpdateGuide')}
            </a>
          )}
        </div>
      </div>
    </section>
  )
}

export function DatabaseStatusCard({ status }: { status: MigrationStatus }) {
  const { t } = useI18n()
  return (
    <section
      className={`rounded-lg border p-5 ${
        status.databaseReachable
          ? 'border-success/30 bg-success-soft/70'
          : 'border-primary/30 bg-primary-soft/70'
      }`}>
      <div className='flex items-start gap-3'>
        {status.databaseReachable ? (
          <CheckCircle2 className='mt-0.5 size-5 shrink-0 text-success' />
        ) : (
          <ServerCog className='mt-0.5 size-5 shrink-0 text-primary' />
        )}
        <div>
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
    <section className='rounded-lg border border-line bg-raised/70 p-5 backdrop-blur-xl sm:p-6'>
      <div className='flex items-start gap-3'>
        <div className='rounded-lg bg-primary-soft p-2.5 text-primary'>
          <ArrowUpCircle className='size-5' />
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

      <div className='mt-5 divide-y divide-line rounded-lg border border-line bg-raised/60'>
        {pendingMigrations.map((migration) => (
          <div
            key={migration.id}
            className='flex items-center justify-between gap-3 px-4 py-3'>
            <span className='min-w-0 truncate font-mono text-sm text-ink-muted'>
              {migration.file.split('/').pop()}
            </span>
            <span className='shrink-0 text-sm font-medium text-primary'>
              {t('notRun')}
            </span>
          </div>
        ))}
      </div>

      {sourceNeedsUpdate ? (
        <p className='mt-4 rounded-lg border border-primary/30 bg-primary-soft p-4 text-sm text-primary'>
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
            <Loader2 className='size-4 animate-spin' />
          ) : (
            <ArrowUpCircle className='size-4' />
          )}
          {isRunning ? t('upgrading') : t('applyChanges')}
        </button>
      )}
    </section>
  )
}
