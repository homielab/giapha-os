import type { Metadata } from 'next'

import HallEditForm from '@/components/hall/HallEditForm'
import { getGateway } from '@/connectors/cloud/serverConnector'
import { getIsAdmin } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { personsRepository } from '@/repositories'
import { loadHalls } from '@/services/hall'
import type { Person } from '@/types'
import { emptyHallInput } from '@/utils/hall'
import { PERSON_PICKER_FIELDS } from '@/utils/personColumns'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('hallEditTitle') }
}

export default async function HallEditPage() {
  const [{ t }, isAdmin] = await Promise.all([
    getServerTranslations(),
    getIsAdmin()
  ])
  const main = 'mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8'
  const title = 'font-display text-title font-semibold text-ink'

  if (!isAdmin)
    return (
      <main className={main}>
        <h1 className={title}>{t('accessDenied')}</h1>
        <p role='alert' className='vui-alert mt-4 text-sm' data-tone='danger'>
          {t('dataAccessDenied')}
        </p>
      </main>
    )

  const gateway = await getGateway()
  const { halls, status } = await loadHalls(gateway)
  if (status !== 'ok')
    return (
      <main className={main}>
        <h1 className={title}>{t('hallEditTitle')}</h1>
        <p
          role='alert'
          className='vui-alert mt-4 text-sm'
          data-tone={status === 'missing' ? 'accent' : 'danger'}>
          {t(status === 'missing' ? 'hallUpgrade' : 'hallLoadFailed')}
        </p>
      </main>
    )

  const persons =
    await personsRepository(gateway).listByBirthYear(PERSON_PICKER_FIELDS)
  const hall = halls[0]

  return (
    <main className={main}>
      <h1 className={`${title} mb-6`}>
        {t(hall ? 'hallEditTitle' : 'hallEditNewTitle')}
      </h1>
      <HallEditForm
        initial={hall ?? emptyHallInput()}
        persons={persons as unknown as Person[]}
      />
    </main>
  )
}
