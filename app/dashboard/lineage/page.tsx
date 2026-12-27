import { Baby, HeartHandshake, Network } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import LineageManager from '@/components/LineageManager'
import { getGateway } from '@/connectors/cloud/serverConnector'
import { getProfile } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { personsRepository, relationshipsRepository } from '@/repositories'
import { Person, Relationship } from '@/types'
import { PERSON_LIST_FIELDS, RELATIONSHIP_FIELDS } from '@/utils/personColumns'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('lineagePageTitle') }
}

export default async function LineagePage() {
  const [{ t }, profile] = await Promise.all([
    getServerTranslations(),
    getProfile()
  ])

  if (profile?.role !== 'admin' || !profile.is_active) {
    redirect('/dashboard')
  }

  const gateway = await getGateway()

  const [personRows, relationshipRows] = await Promise.all([
    personsRepository(gateway).listByBirthYear(PERSON_LIST_FIELDS),
    relationshipsRepository(gateway).listByCreation(RELATIONSHIP_FIELDS)
  ])

  // PERSON_LIST_FIELDS leaves out note/created_at; no view reads them.
  const persons = personRows as Person[]
  // RELATIONSHIP_FIELDS leaves out note/updated_at; no view reads them.
  const relationships = relationshipRows as Relationship[]

  return (
    <main className='flex w-full flex-1 flex-col overflow-auto pt-8'>
      <div className='mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='font-display text-title font-semibold text-ink'>
            {t('lineagePageTitle')}
          </h1>
          <p className='mt-2 max-w-2xl text-sm text-ink-muted'>
            {t('lineagePageDescription')}
          </p>
          <p className='mt-3 text-sm print:hidden'>
            <Link
              href='/dashboard/lineage/book'
              className='vui-link font-medium'>
              {t('lineageBookOpen')} →
            </Link>
          </p>
        </div>

        {/* Info cards */}
        <div className='mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2'>
          <div className='vui-card p-5'>
            <div className='flex items-start gap-3'>
              <Network
                className='mt-0.5 size-4 shrink-0 text-primary'
                aria-hidden='true'
              />
              <div>
                <h3 className='mb-1 text-base font-semibold text-ink'>
                  {t('lineageGenerationCardTitle')}
                </h3>
                <p className='text-sm leading-relaxed text-ink-muted'>
                  {t('lineageGenerationCardText')}
                </p>
              </div>
            </div>
          </div>
          <div className='vui-card flex flex-col gap-4 p-5'>
            <div className='flex items-start gap-3'>
              <Baby
                className='mt-0.5 size-4 shrink-0 text-primary'
                aria-hidden='true'
              />
              <div>
                <h3 className='mb-1 text-base font-semibold text-ink'>
                  {t('lineageBirthOrderCardTitle')}
                </h3>
                <p className='text-sm leading-relaxed text-ink-muted'>
                  {t('lineageBirthOrderCardText')}
                </p>
              </div>
            </div>
            <div className='flex items-start gap-3'>
              <HeartHandshake
                className='mt-0.5 size-4 shrink-0 text-primary'
                aria-hidden='true'
              />
              <div>
                <h3 className='mb-1 text-base font-semibold text-ink'>
                  {t('lineageInLawCardTitle')}
                </h3>
                <p className='text-sm leading-relaxed text-ink-muted'>
                  {t('lineageInLawCardText')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Manager */}
        <div className='vui-card p-5 sm:p-8'>
          <LineageManager persons={persons} relationships={relationships} />
        </div>
      </div>
    </main>
  )
}
