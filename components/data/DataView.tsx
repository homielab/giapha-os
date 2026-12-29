'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Card } from '@homielab/vui-react/card'

import DataCheck from '@/components/data/DataCheck'
import DataImportExport from '@/components/data/DataImportExport'
import DuplicateScan from '@/components/data/DuplicateScan'
import LunarRecompute from '@/components/data/LunarRecompute'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useI18n } from '@/lib/i18n/useI18n'

/** The tools of the data page, for administrators. Everything runs in the browser. */
export default function DataView() {
  const { t } = useI18n()
  const { session } = useAppConfig()

  if (!session.isAdmin)
    return (
      <Alert tone='danger' live className='text-sm'>
        {t('dataAccessDenied')}
      </Alert>
    )
  return (
    <div className='space-y-6'>
      <section>
        <h2 className={GROUP_TITLE}>{t('dataGroupBackup')}</h2>
        <DataImportExport />
      </section>
      <section>
        <h2 className={GROUP_TITLE}>{t('dataCheckTitle')}</h2>
        <Card role='none' className='*:gap-0 *:divide-y *:divide-line *:p-0'>
          <DataCheck />
          <DuplicateScan />
          <LunarRecompute />
        </Card>
      </section>
    </div>
  )
}

const GROUP_TITLE = 'mb-3 font-display text-heading font-semibold text-ink'
