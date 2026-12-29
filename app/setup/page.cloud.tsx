import { promises as fs } from 'fs'
import path from 'path'

import { Card } from '@homielab/vui-react/card'
import {
  ArrowLeftIcon,
  DatabaseIcon,
  PlayIcon
} from '@homielab/vui-react/icons'
import { Link as VuiLink } from '@homielab/vui-react/link'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import Link from 'next/link'

import Footer from '@/components/layout/Footer'
import { databaseUrl } from '@/connectors/cloud/env'
import { getServerTranslations } from '@/lib/i18n/server'

import CopyButton from './CopyButton'
import InstallButton from './InstallButton'

const backLink = buttonProps({ variant: 'quiet' })

export default async function SetupPage() {
  const { t } = await getServerTranslations()
  // With a database connection (SUPABASE_DB_URL, or the one the Vercel
  // integration sets) the page installs the schema itself.
  const canInstall = Boolean(databaseUrl())
  let sqlBundle = ''
  try {
    const schemaPath = path.join(process.cwd(), 'docs', 'schema.sql')
    const migrationsPath = path.join(process.cwd(), 'docs', 'migrations')
    const migrationFiles = (await fs.readdir(migrationsPath))
      .filter((fileName) => fileName.endsWith('.sql'))
      .sort()
    const schemaContent = await fs.readFile(schemaPath, 'utf-8')
    const migrationContents = await Promise.all(
      migrationFiles.map((fileName) =>
        fs.readFile(path.join(migrationsPath, fileName), 'utf-8')
      )
    )

    sqlBundle = [
      '-- GIAPHA-OS: schema + all migrations (idempotent bundle)',
      '-- Run this entire script once in Supabase SQL Editor.',
      '',
      '-- docs/schema.sql',
      schemaContent,
      ...migrationContents.flatMap((content, index) => [
        '',
        `-- docs/migrations/${migrationFiles[index]}`,
        content
      ])
    ].join('\n')
  } catch (error) {
    console.error('Error reading database SQL bundle:', error)
    sqlBundle =
      '-- Error: Could not read the database initialization SQL bundle.'
  }

  return (
    <div className='relative flex min-h-screen flex-col overflow-hidden bg-canvas select-none'>
      <div className='mx-auto flex w-full max-w-5xl flex-1 flex-col items-center px-4 pt-20 pb-12'>
        <Card role='none' className='mb-8 w-full *:block *:p-8 sm:*:p-10'>
          <div className='mb-6 flex items-center gap-4'>
            <div className='rounded-md bg-info-soft p-4 text-info'>
              <DatabaseIcon className='block size-8' aria-hidden='true' />
            </div>
            <div>
              <h2 className='font-display text-title font-semibold text-ink'>
                {t('setupTitle')}
              </h2>
              <p className='text-sm text-ink-muted'>{t('setupDescription')}</p>
            </div>
          </div>

          {canInstall && (
            <div className='mb-8 rounded-lg bg-fill p-6'>
              <p className='mb-4 text-sm text-ink-muted'>
                {t('setupInstallHint')}
              </p>
              <InstallButton />
            </div>
          )}

          {canInstall && (
            <h3 className='mb-4 text-base font-semibold text-ink'>
              {t('setupManualTitle')}
            </h3>
          )}

          <div className='grid grid-cols-1 gap-8 md:grid-cols-2'>
            <div className='space-y-6'>
              <div className='h-full rounded-lg border border-line p-6'>
                <h3 className='mb-4 flex items-center gap-2 text-base font-semibold text-ink'>
                  <PlayIcon
                    className='size-5 text-ink-muted'
                    aria-hidden='true'
                  />
                  {t('setupInstructions')}
                </h3>

                <ol className='list-inside list-decimal space-y-4 text-sm text-ink-muted'>
                  <li className='leading-relaxed'>
                    {t('clickButton')}{' '}
                    <strong className='font-medium text-ink'>
                      {t('copyAllSql')}
                    </strong>{' '}
                    {t('copyBundleDescription')}
                  </li>
                  <li className='leading-relaxed'>
                    {t('open')}{' '}
                    <VuiLink
                      href='https://supabase.com/dashboard/project/_/sql/new'
                      target='_blank'
                      rel='noopener noreferrer'
                      className='font-medium'>
                      Supabase SQL Editor
                    </VuiLink>{' '}
                    {t('openSqlEditor')}
                  </li>
                  <li className='leading-relaxed'>{t('pasteSql')}</li>
                  <li className='leading-relaxed'>{t('runSql')}</li>
                  <li className='leading-relaxed'>{t('returnAndReload')}</li>
                </ol>

                <div className='mt-8'>
                  <CopyButton content={sqlBundle} />
                </div>
              </div>
            </div>

            <div className='col-span-1 flex h-[400px] flex-col overflow-hidden rounded-lg border border-line bg-fill'>
              <div className='flex items-center justify-between border-b border-line px-4 py-2'>
                <span className='font-mono text-sm text-ink-muted'>
                  {t('sqlBundle')}
                </span>
              </div>
              <div className='custom-scrollbar w-full flex-grow overflow-y-auto p-4'>
                <pre className='font-mono text-sm leading-relaxed whitespace-pre text-ink'>
                  <code>{sqlBundle}</code>
                </pre>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Link
        href='/login'
        {...backLink}
        className={cx(backLink.className, 'absolute top-6 left-6 z-20')}>
        <ArrowLeftIcon className='size-4' aria-hidden='true' />
        {t('backToLogin')}
      </Link>

      <Footer className='mt-auto' />
    </div>
  )
}
