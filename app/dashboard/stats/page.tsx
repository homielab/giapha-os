import FamilyStats from '@/components/FamilyStats'
import { getGateway } from '@/connectors/cloud/serverConnector'
import { getServerTranslations } from '@/lib/i18n/server'
import { personsRepository, relationshipsRepository } from '@/repositories'
import {
  computeFamilyStats,
  STATS_PERSON_COLUMNS,
  STATS_RELATIONSHIP_COLUMNS
} from '@/utils/familyStats'

export async function generateMetadata() {
  const { t } = await getServerTranslations()

  return { title: t('statsPageTitle') }
}

export default async function StatsPage() {
  const [{ t }, gateway] = await Promise.all([
    getServerTranslations(),
    getGateway()
  ])

  // Only the columns the counts need, and only marriages; the totals are
  // computed here so the browser receives the numbers, not the whole family.
  const [persons, relationships] = await Promise.all([
    personsRepository(gateway).list(STATS_PERSON_COLUMNS),
    relationshipsRepository(gateway).list(STATS_RELATIONSHIP_COLUMNS, {
      type: 'marriage'
    })
  ])

  const stats = computeFamilyStats(persons, relationships)

  return (
    <div className='relative flex w-full flex-1 flex-col pb-12'>
      <div className='relative z-20 mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8'>
        <h1 className='font-display text-title font-semibold text-ink'>
          {t('statsPageTitle')}
        </h1>
        <p className='mt-1 text-sm text-ink-muted'>
          {t('statsPageDescription')}
        </p>
      </div>

      <main className='mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 lg:px-8'>
        <FamilyStats stats={stats} />
      </main>
    </div>
  )
}
