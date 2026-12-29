'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Card } from '@homielab/vui-react/card'
import { ShieldCheckIcon } from '@homielab/vui-react/icons'
import { Table } from '@homielab/vui-react/table'

import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'

export const PRIVACY_URL =
  'https://github.com/homielab/giapha-os/blob/main/PRIVACY.md'

/** One row per difference: the topic, then the same key with `Local` and `Cloud`. */
const ROWS = [
  'compareWhere',
  'compareWho',
  'compareAccount',
  'compareInternet',
  'compareSetup',
  'compareBackup'
] as const satisfies readonly TranslationKey[]

export const PROMISES = [
  'promiseNoSending',
  'promiseNoTracking',
  'promiseNetwork',
  'promiseExport'
] as const satisfies readonly TranslationKey[]

/**
 * The two ways to keep a family tree side by side, that they do not sync, and the promise
 * about the family's data. The app names the columns from where its user sits ("on this
 * device"); the web names them "app" and "web".
 */
export default function SourceComparison({
  view = 'app'
}: {
  view?: 'app' | 'web'
}) {
  const { t } = useI18n()
  const web = view === 'web'
  return (
    <>
      <section className='space-y-3'>
        <h2 className='font-display text-lg font-semibold text-ink'>
          {t('compareTitle')}
        </h2>
        <Table label={t('compareTitle')}>
          <thead>
            <tr>
              <th scope='col' className='whitespace-normal'>
                {t('compareTopic')}
              </th>
              <th scope='col' className='w-2/5 whitespace-normal'>
                {t(web ? 'compareApp' : 'compareLocal')}
              </th>
              <th scope='col' className='w-2/5 whitespace-normal'>
                {t(web ? 'compareWeb' : 'compareCloud')}
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row}>
                <th scope='row' className='align-top whitespace-normal'>
                  {t(row)}
                </th>
                <td className='align-top whitespace-normal'>
                  {t(`${row}Local`)}
                </td>
                <td className='align-top whitespace-normal'>
                  {t(`${row}Cloud`)}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Alert>{t('sourceNoSync')}</Alert>
      </section>

      <Card role='none' className='*:gap-3 *:p-5 sm:*:p-6'>
        <h2 className='flex items-center gap-2 font-display text-lg font-semibold text-ink'>
          <ShieldCheckIcon className='size-5 text-success' aria-hidden='true' />
          {t('promiseTitle')}
        </h2>
        <ul className='list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink'>
          {PROMISES.map((promise) => (
            <li key={promise}>{t(promise)}</li>
          ))}
        </ul>
        <a
          href={PRIVACY_URL}
          target='_blank'
          rel='noreferrer'
          className='self-start text-sm font-medium text-primary hover:underline'>
          {t('promiseLink')}
        </a>
      </Card>
    </>
  )
}
