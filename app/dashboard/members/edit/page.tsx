import type { Metadata } from 'next'
import { Suspense } from 'react'

import MemberEditView from '@/components/member/MemberEditView'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('editMember') }
}

// The page loads its data in the browser (components/member/MemberEditView.tsx).
export default function Page() {
  return (
    <Suspense fallback={null}>
      <MemberEditView />
    </Suspense>
  )
}
