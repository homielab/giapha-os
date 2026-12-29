'use client'

import LazyDialog from '@/components/layout/LazyDialog'
import { memberDetailModal } from '@/components/lazyParts'
import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'

const NO_PROPS = {}

/** The member window, fetched when a member is opened or added, or named in the address. */
export default function LazyMemberDetailModal() {
  const { t } = useI18n()
  const {
    memberModalId,
    setMemberModalId,
    showCreateMember,
    setShowCreateMember
  } = useMemberListView()
  return (
    <LazyDialog
      part={memberDetailModal}
      props={NO_PROPS}
      open={Boolean(memberModalId || showCreateMember)}
      onClose={() => {
        setMemberModalId(null)
        setShowCreateMember(false)
      }}
      label={t(showCreateMember ? 'addMember' : 'memberDetails')}
    />
  )
}
