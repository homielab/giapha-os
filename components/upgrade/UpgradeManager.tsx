'use client'

import { CircleArrowUpIcon, RefreshCwIcon } from '@homielab/vui-react/icons'
import { useMemo, useState } from 'react'

import {
  getMigrationStatus,
  runPendingMigrations,
  type MigrationStatus
} from '@/app/actions/migrations'
import {
  DatabaseStatusCard,
  PendingMigrationsPanel,
  SourceStatusCard,
  SystemUpdatedPanel,
  UnavailablePanel
} from '@/components/upgrade/UpgradePanels'
import { useI18n } from '@/lib/i18n/useI18n'

export default function UpgradeManager({
  initialStatus
}: {
  initialStatus: MigrationStatus
}) {
  const { t } = useI18n()
  const [status, setStatus] = useState(initialStatus)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const pendingMigrations = useMemo(
    () =>
      status.databaseReachable
        ? status.migrations.filter((migration) => !migration.appliedAt)
        : [],
    [status.databaseReachable, status.migrations]
  )
  const hasPendingMigrations = pendingMigrations.length > 0
  const sourceNeedsUpdate = status.source.state !== 'current'
  const canRunMigrations =
    hasPendingMigrations &&
    status.configured &&
    status.databaseReachable &&
    !sourceNeedsUpdate

  const refreshStatus = async () => {
    setIsRefreshing(true)
    setMessage(null)
    try {
      setStatus(await getMigrationStatus())
    } catch {
      setMessage(t('upgradeRefreshError'))
    } finally {
      setIsRefreshing(false)
    }
  }

  const runMigrations = async () => {
    if (!canRunMigrations) return

    setIsRunning(true)
    setMessage(null)
    try {
      const result = await runPendingMigrations()
      setMessage(
        result.success
          ? result.message || t('databaseUpdated')
          : result.error || t('databaseUpdateError')
      )
      setStatus(await getMigrationStatus())
    } catch {
      setMessage(t('databaseUpdateFailed'))
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <div className='space-y-5'>
      <section className='vui-card p-5 sm:p-6'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
          <div className='flex items-start gap-3'>
            <div className='rounded-lg bg-primary-soft p-2.5 text-primary'>
              <CircleArrowUpIcon className='block size-5' aria-hidden='true' />
            </div>
            <div>
              <h2 className='font-display text-xl font-semibold text-ink'>
                {t('upgradeCheckTitle')}
              </h2>
              <p className='mt-1 max-w-2xl text-sm text-ink-muted'>
                {t('upgradeCheckDescription')}
              </p>
            </div>
          </div>
          <button
            type='button'
            onClick={refreshStatus}
            disabled={isRefreshing || isRunning}
            className='vui-btn self-start'
            data-variant='secondary'>
            {isRefreshing ? (
              <span className='vui-spinner' data-size='sm' aria-hidden='true' />
            ) : (
              <RefreshCwIcon className='size-4' aria-hidden='true' />
            )}
            {t('checkAgain')}
          </button>
        </div>
      </section>

      <div className='grid gap-4 md:grid-cols-2'>
        <SourceStatusCard
          status={status}
          sourceNeedsUpdate={sourceNeedsUpdate}
        />
        <DatabaseStatusCard status={status} />
      </div>

      {message && (
        <p className='vui-alert text-sm' data-tone='info'>
          {message}
        </p>
      )}

      {!status.databaseReachable ? (
        <UnavailablePanel status={status} />
      ) : hasPendingMigrations ? (
        <PendingMigrationsPanel
          pendingMigrations={pendingMigrations}
          sourceNeedsUpdate={sourceNeedsUpdate}
          isRunning={isRunning}
          isRefreshing={isRefreshing}
          onRun={runMigrations}
        />
      ) : (
        <SystemUpdatedPanel />
      )}
    </div>
  )
}
