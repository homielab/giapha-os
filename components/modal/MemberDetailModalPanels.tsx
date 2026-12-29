'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { m } from 'framer-motion'
import { Ref } from 'react'

import { MemberDetailSkeleton } from '@/components/member/detail/MemberDetailSkeleton'
import MemberDetailContent from '@/components/member/MemberDetailContent'
import MemberForm, { RequestLeave } from '@/components/member/MemberForm'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

export function LoadingPanel() {
  const { t } = useI18n()
  // Same layout as the member view, so the content does not jump when the
  // member arrives.
  return <MemberDetailSkeleton label={t('loadingMember')} />
}

export function ErrorPanel({
  error,
  onClose
}: {
  error: string
  onClose: () => void
}) {
  const { t } = useI18n()
  return (
    <m.div
      key='error'
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.12 }}
      className='flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center'>
      <Alert tone='danger' live className='text-left'>
        {error}
      </Alert>
      <Button variant='secondary' onClick={onClose} className='mt-2'>
        {t('close')}
      </Button>
    </m.div>
  )
}

export function EditPanel({
  formInitialData,
  isAdmin,
  privateLoaded = true,
  onSuccess,
  onCancel,
  leaveRef
}: {
  formInitialData: Person
  isAdmin: boolean
  privateLoaded?: boolean
  onSuccess: (personId: string) => void
  onCancel: () => void
  leaveRef: Ref<RequestLeave>
}) {
  const { t } = useI18n()
  return (
    <m.div
      key='editing'
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.12 }}
      className='custom-scrollbar flex-1 overflow-y-auto px-4 pt-16 pb-8 sm:px-8'>
      <h2 className='mb-6 font-display text-title font-semibold text-ink'>
        {t('editMember')}
      </h2>
      <MemberForm
        initialData={formInitialData}
        isEditing={true}
        groupHeading='h3'
        isAdmin={isAdmin}
        privateLoaded={privateLoaded}
        onSuccess={onSuccess}
        onCancel={onCancel}
        leaveRef={leaveRef}
      />
    </m.div>
  )
}

export function CreatePanel({
  isAdmin,
  onSuccess,
  onCancel,
  leaveRef
}: {
  isAdmin: boolean
  onSuccess: (personId: string) => void
  onCancel: () => void
  leaveRef: Ref<RequestLeave>
}) {
  const { t } = useI18n()
  return (
    <m.div
      key='creating'
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.12 }}
      className='custom-scrollbar flex-1 overflow-y-auto px-4 pt-16 pb-8 sm:px-8'>
      <h2 className='mb-6 font-display text-title font-semibold text-ink'>
        {t('newMember')}
      </h2>
      <MemberForm
        isAdmin={isAdmin}
        groupHeading='h3'
        onSuccess={onSuccess}
        onCancel={onCancel}
        leaveRef={leaveRef}
      />
    </m.div>
  )
}

export function DetailPanel({
  person,
  privateData,
  isAdmin,
  canEdit
}: {
  person: Person
  privateData: Record<string, unknown> | null
  isAdmin: boolean
  canEdit: boolean
}) {
  return (
    <m.div
      key='details'
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.12 }}
      className='custom-scrollbar flex-1 overflow-y-auto'>
      <MemberDetailContent
        person={person}
        privateData={privateData}
        isAdmin={isAdmin}
        canEdit={canEdit}
      />
    </m.div>
  )
}
