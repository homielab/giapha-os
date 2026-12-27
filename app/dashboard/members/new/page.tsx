import type { Metadata } from 'next'
import { Suspense } from 'react'

import NewMemberView from '@/components/member/NewMemberView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('newMember') }
}

// The page loads its data in the browser (components/member/NewMemberView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <NewMemberView />
    </Suspense>
  )
}
