import type { Metadata } from 'next'
import { Suspense } from 'react'

import MembersView from '@/components/member/MembersView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('familyTree') }
}

// The page loads its data in the browser (components/member/MembersView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <MembersView />
    </Suspense>
  )
}
