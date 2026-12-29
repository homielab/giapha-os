'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { CircleArrowUpIcon } from '@homielab/vui-react/icons'
import { Tag } from '@homielab/vui-react/tag'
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
    <Alert tone={ok ? 'success' : 'accent'}>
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
    </Alert>
  )
}

export function UnavailablePanel({ status }: { status: MigrationStatus }) {
  const { t } = useI18n()
  return (
    <Alert tone='accent'>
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
    </Alert>
  )
}

export function SystemUpdatedPanel() {
  const { t } = useI18n()
  return (
    <Alert tone='success'>
      <h2 className='text-base font-semibold text-ink'>{t('systemUpdated')}</h2>
      <p className='mt-1 text-sm text-ink-muted'>{t('systemSynced')}</p>
    </Alert>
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
    <Alert tone={isCurrent ? 'success' : 'accent'} className='*:min-w-0'>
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
    </Alert>
  )
}

export function DatabaseStatusCard({ status }: { status: MigrationStatus }) {
  const { t } = useI18n()
  return (
    <Alert tone={status.databaseReachable ? 'success' : 'accent'}>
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
    </Alert>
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
    <Card role='none' className='*:block *:p-5 sm:*:p-6'>
      <div className='flex items-start gap-3'>
        <div className='rounded-lg bg-primary-soft p-2.5 text-primary'>
          <CircleArrowUpIcon className='block size-5' aria-hidden='true' />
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
            <Tag tone='accent' className='shrink-0'>
              {t('notRun')}
            </Tag>
          </div>
        ))}
      </div>

      {sourceNeedsUpdate ? (
        <Alert tone='accent' className='mt-4 text-sm'>
          {t('updateSourceFirst')}
        </Alert>
      ) : (
        <Button
          icon={<CircleArrowUpIcon className='block size-4' />}
          onClick={onRun}
          loading={isRunning}
          disabled={isRefreshing}
          className='mt-5'>
          {isRunning ? t('upgrading') : t('applyChanges')}
        </Button>
      )}
    </Card>
  )
}
