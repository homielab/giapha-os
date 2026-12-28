'use client'

import FamilyIntroduction from '@/components/family/FamilyIntroduction'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { familySettings } from '@/lib/data/resources'

/** The text about the family, loaded in the browser. */
export default function FamilyView() {
  const { session } = useAppConfig()
  const { data } = useData(familySettings)

  // The loader never fails: settings that cannot be read say so in `status`.
  if (!data) return <LoadingComponent />

  return (
    <FamilyIntroduction
      introduction={data.introduction}
      status={data.status}
      isAdmin={session.isAdmin}
    />
  )
}
