'use client'

import { Alert } from '@homielab/vui-react/alert'

import KinshipFinder from '@/components/kinship/KinshipFinder'
import KinshipGuideSections from '@/components/kinship/KinshipGuideSections'
import KinshipTermsEditor from '@/components/kinship/KinshipTermsEditor'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { AvatarUrlProvider } from '@/context/AvatarUrlContext'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { kinshipSources } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'

/**
 * "How do I call this relative", loaded in the browser, and for administrators the
 * family's own terms. One request signs every avatar of the page.
 */
export default function KinshipView() {
  const { t } = useI18n()
  const { session } = useAppConfig()
  const { data, error } = useData(kinshipSources)

  if (!data) {
    // The route's error screen; its "try again" starts a fresh load.
    if (error !== undefined) throw error
    return <LoadingComponent />
  }

  const { settings } = data
  return (
    <main className='mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6 lg:px-8'>
      <AvatarUrlProvider signedUrls={data.signedAvatarUrls}>
        <KinshipFinder
          persons={data.persons}
          relationships={data.relationships}
          customTerms={settings.kinshipTerms}
        />
      </AvatarUrlProvider>
      {/* How it works, the tables and the family's own terms: for the curious */}
      <details className='vui-card mt-6 p-4 sm:p-6'>
        <summary className='cursor-pointer text-base font-semibold text-ink'>
          {t('kinshipLearnMore')}
        </summary>
        <div className='mt-4 space-y-4'>
          <KinshipGuideSections />
          {session.isAdmin &&
            (settings.status === 'ok' ? (
              <KinshipTermsEditor terms={settings.kinshipTerms} />
            ) : (
              <Alert tone='accent' className='text-sm'>
                {t(
                  settings.status === 'missing'
                    ? 'familySettingsUpgrade'
                    : 'familySettingsLoadFailed'
                )}
              </Alert>
            ))}
        </div>
      </details>
    </main>
  )
}
