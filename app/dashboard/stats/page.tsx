import FamilyStatsView from '@/components/FamilyStatsView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata() {
  const { t } = await getServerTranslations()

  return { title: t('statsPageTitle') }
}

// The page loads its data in the browser (components/FamilyStatsView.tsx).
export default async function StatsPage() {
  const { t } = await getServerTranslations()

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

      <FamilyStatsView />
    </div>
  )
}
