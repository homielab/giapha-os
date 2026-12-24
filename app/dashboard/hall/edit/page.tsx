import type { Metadata } from 'next'

import HallEditForm from '@/components/hall/HallEditForm'
import { getServerTranslations } from '@/lib/i18n/server'
import { loadHalls } from '@/services/hall'
import type { Person } from '@/types'
import { emptyHallInput } from '@/utils/hall'
import { PERSON_PICKER_COLUMNS } from '@/utils/personColumns'
import { fetchAllRowsOrThrow } from '@/utils/supabase/fetchAll'
import { getGateway } from '@/utils/supabase/gateway'
import { getIsAdmin, getSupabase } from '@/utils/supabase/queries'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('hallEditTitle') }
}

export default async function HallEditPage() {
  const [{ t }, supabase, isAdmin] = await Promise.all([
    getServerTranslations(),
    getSupabase(),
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

  const { halls, status } = await loadHalls(await getGateway())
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

  const { data: persons } = await fetchAllRowsOrThrow((from, to) =>
    supabase
      .from('persons')
      .select(PERSON_PICKER_COLUMNS)
      .order('birth_year', { ascending: true, nullsFirst: false })
      .order('id')
      .range(from, to)
  )
  const hall = halls[0]

  return (
    <main className={main}>
      <h1 className={`${title} mb-6`}>
        {t(hall ? 'hallEditTitle' : 'hallEditNewTitle')}
      </h1>
      <HallEditForm
        initial={hall ?? emptyHallInput()}
        persons={(persons ?? []) as unknown as Person[]}
      />
    </main>
  )
}
