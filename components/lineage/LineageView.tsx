'use client'

import { Baby, HeartHandshake, Network } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

import LoadingComponent from '@/components/layout/LoadingComponent'
import LineageManager from '@/components/lineage/LineageManager'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { familyTree } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'

/** The administrator's tools that number the generations and the birth order. */
export default function LineageView() {
  const { session } = useAppConfig()
  const router = useRouter()

  useEffect(() => {
    if (!session.isAdmin) router.replace('/dashboard')
  }, [session.isAdmin, router])

  return session.isAdmin ? <LineageTools /> : null
}

function LineageTools() {
  const { t } = useI18n()
  const { data, error } = useData(familyTree)

  if (!data) {
    // The route's error screen; its "try again" starts a fresh load.
    if (error !== undefined) throw error
    return <LoadingComponent />
  }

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
          <LineageManager
            persons={data.persons}
            relationships={data.relationships}
          />
        </div>
      </div>
    </main>
  )
}
