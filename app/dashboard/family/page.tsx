import type { Metadata } from 'next'

import FamilyView from '@/components/FamilyView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('familyIntroTitle') }
}

// The page loads its data in the browser (components/FamilyView.tsx).
export default async function FamilyIntroductionPage() {
  const { t } = await getServerTranslations()

  return (
    <main className='mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8'>
      <h1 className='font-display text-title font-semibold text-ink'>
        {t('familyIntroTitle')}
      </h1>
      <p className='mt-1 mb-6 text-sm text-ink-muted'>
        {t('familyIntroDescription')}
      </p>
      <FamilyView />
    </main>
  )
}
