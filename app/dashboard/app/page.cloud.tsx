import type { Metadata } from 'next'

import UseAppView from '@/components/sources/UseAppView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()
  return { title: t('useAppTitle') }
}

// A page of the web only: the app does not send its user to the app.
export default function UseAppPage() {
  return <UseAppView />
}
