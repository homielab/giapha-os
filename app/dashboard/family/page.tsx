import type { Metadata } from 'next'

import FamilyIntroduction from '@/components/FamilyIntroduction'
import { getGateway } from '@/connectors/cloud/serverConnector'
import { getIsAdmin } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { loadFamilySettings } from '@/services/settings'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('familyIntroTitle') }
}

export default async function FamilyIntroductionPage() {
  const [{ t }, gateway, isAdmin] = await Promise.all([
    getServerTranslations(),
    getGateway(),
    getIsAdmin()
  ])
  const { introduction, status } = await loadFamilySettings(gateway)

  return (
    <main className='mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8'>
      <h1 className='font-display text-title font-semibold text-ink'>
        {t('familyIntroTitle')}
      </h1>
      <p className='mt-1 mb-6 text-sm text-ink-muted'>
        {t('familyIntroDescription')}
      </p>
      <FamilyIntroduction
        introduction={introduction}
        status={status}
        isAdmin={isAdmin}
      />
    </main>
  )
}
