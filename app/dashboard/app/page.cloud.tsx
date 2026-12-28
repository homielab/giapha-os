import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import UseAppView from '@/components/sources/UseAppView'
import { hasAppLinks } from '@/lib/appLinks'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('useAppTitle') }
}

// A page of the web only: the app does not send its user to the app.
export default function UseAppPage() {
  // Nothing to offer before the app's first release: the page would only say "coming soon".
  if (!hasAppLinks()) notFound()
  return <UseAppView />
}
