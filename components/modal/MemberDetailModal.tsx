'use client'

import { Button } from '@homielab/vui-react/button'
import { Dialog, DialogContent } from '@homielab/vui-react/dialog'
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  PencilIcon,
  XIcon
} from '@homielab/vui-react/icons'
import { buttonProps } from '@homielab/vui-react/vui'
import Link from 'next/link'
import {
  ReactNode,
  Ref,
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState
} from 'react'

import { useUser } from '@/components/layout/UserProvider'
import type { RequestLeave } from '@/components/member/MemberForm'
import {
  CreatePanel,
  DetailPanel,
  EditPanel,
  ErrorPanel,
  LoadingPanel
} from '@/components/modal/MemberDetailModalPanels'
import ViewOnTreeLink from '@/components/tree/ViewOnTreeLink'
import { useMemberListView } from '@/context/useMemberListView'
import { withPrivateDetails } from '@/core/members/privateDetails'
import { Person } from '@/core/types'
import { useDialogClose } from '@/hooks/useDialogClose'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { personsRepository, privateDetailsRepository } from '@/repositories'
import { createLatestGuard } from '@/utils/latestOnly'
import { memberHref } from '@/utils/memberLinks'
import { shouldCloseMemberModalOnEscape } from '@/utils/memberModalEscape'

const linkButton = buttonProps({ variant: 'secondary' })

export function ModalHeaderActions({
  isEditing,
  canEdit,
  person,
  onBack,
  onStartEdit,
  onClose
}: {
  isEditing: boolean
  canEdit: boolean
  person: Person | null
  onBack: () => void
  onStartEdit: () => void
  onClose: () => void
}) {
  const { t } = useI18n()
  return (
    <div className='absolute top-4 right-4 z-20 flex items-center gap-2 sm:top-5 sm:right-5'>
      {isEditing ? (
        /* In edit mode — show back button */
        <Button
          variant='secondary'
          icon={<ArrowLeftIcon className='block size-4' />}
          onClick={onBack}
          className='shrink-0'
          aria-label={t('backToPrevious')}>
          <span className='hidden sm:inline'>{t('backToPrevious')}</span>
        </Button>
      ) : (
        person && (
          <>
            {/* Every role; the new URL has no memberModalId, so the modal closes */}
            <ViewOnTreeLink
              personId={person.id}
              className={linkButton.className}
              data-variant='secondary'
              compact
            />
            {canEdit && (
              <>
                <Link
                  href={memberHref(person.id)}
                  {...linkButton}
                  aria-label={t('view')}>
                  <ExternalLinkIcon className='size-4' aria-hidden='true' />
                  <span className='hidden sm:inline'>{t('view')}</span>
                </Link>
                <Button
                  variant='secondary'
                  icon={<PencilIcon className='block size-4' />}
                  onClick={onStartEdit}
                  aria-label={t('editMember')}>
                  <span className='hidden sm:inline'>{t('editMember')}</span>
                </Button>
              </>
            )}
          </>
        )
      )}
      <Button
        variant='secondary'
        icon={<XIcon className='block size-5' />}
        onClick={onClose}
        title={t('close')}
        aria-label={t('close')}
      />
    </div>
  )
}

function ModalBody({
  loading,
  error,
  isEditing,
  showCreateMember,
  person,
  privateData,
  privateLoaded,
  formInitialData,
  isAdmin,
  canEdit,
  onClose,
  onEditSuccess,
  onCreateSuccess,
  onEditCancel,
  leaveRef
}: {
  loading: boolean
  error: string | null
  isEditing: boolean
  showCreateMember: boolean
  person: Person | null
  privateData: Record<string, unknown> | null
  privateLoaded: boolean
  formInitialData: Person | undefined
  isAdmin: boolean
  canEdit: boolean
  onClose: () => void
  onEditSuccess: (personId: string) => void
  onCreateSuccess: (personId: string) => void
  onEditCancel: () => void
  leaveRef: Ref<RequestLeave>
}) {
  // Each mode is a plain branch; early returns keep the decision flat.
  let panel: ReactNode = null
  if (loading) {
    panel = <LoadingPanel />
  } else if (error) {
    panel = <ErrorPanel error={error} onClose={onClose} />
  } else if (isEditing && formInitialData) {
    panel = (
      <EditPanel
        formInitialData={formInitialData}
        isAdmin={isAdmin}
        privateLoaded={privateLoaded}
        onSuccess={onEditSuccess}
        onCancel={onEditCancel}
        leaveRef={leaveRef}
      />
    )
  } else if (showCreateMember) {
    panel = (
      <CreatePanel
        isAdmin={isAdmin}
        onSuccess={onCreateSuccess}
        onCancel={onClose}
        leaveRef={leaveRef}
      />
    )
  } else if (person) {
    panel = (
      <DetailPanel
        person={person}
        privateData={privateData}
        isAdmin={isAdmin}
        canEdit={canEdit}
      />
    )
  }

  // Panels swap at once (no exit-then-enter wait); each fades in briefly.
  return panel
}

export default function MemberDetailModal() {
  const { t } = useI18n()
  const {
    memberModalId: memberId,
    setMemberModalId,
    showCreateMember,
    setShowCreateMember
  } = useMemberListView()
  const { isAdmin, isEditor: canEdit } = useUser()
  const connector = useConnector()
  const [isEditing, setIsEditing] = useState(false)
  const leaveFormRef = useRef<RequestLeave>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [person, setPerson] = useState<Person | null>(null)
  const [privateData, setPrivateData] = useState<Record<
    string,
    unknown
  > | null>(null)
  // False when an admin's read of the private details failed: the edit form
  // locks those fields and never deletes the stored row.
  const [privateLoaded, setPrivateLoaded] = useState(true)
  const isOpen = Boolean(memberId || showCreateMember)
  // Only the latest member fetch may update the modal: opening A then B
  // quickly must not let a slow response for A replace B.
  const [fetchGuard] = useState(createLatestGuard)
  // The loaded person, only while it is the member the modal is open for, so
  // View/Edit never act on the previous member while the next one loads
  // (kept while closing so the exit animation still shows it).
  const shownPerson = !memberId || person?.id === memberId ? person : null

  const closeModal = useCallback(() => {
    setMemberModalId(null)
    setShowCreateMember(false)
    setIsEditing(false)
  }, [setMemberModalId, setShowCreateMember])

  /** X and Back: through the form while one is open, so it can ask first. */
  const leaveForm = (then: () => void) => {
    if (leaveFormRef.current) leaveFormRef.current(then)
    else then()
  }

  // Esc and a press outside close the detail view, not a form being edited
  const onOpenChange = useDialogClose(isOpen, () => {
    if (shouldCloseMemberModalOnEscape({ isEditing, showCreateMember })) {
      closeModal()
    }
  })
  let dialogLabel = t('memberDetails')
  if (showCreateMember) dialogLabel = t('addMember')
  else if (isEditing) dialogLabel = t('editMember')
  else if (shownPerson) dialogLabel = shownPerson.full_name

  const fetchData = useCallback(
    async (id: string) => {
      const token = fetchGuard.begin()
      setLoading(true)
      setError(null)
      try {
        // Public and (admin-only) private data are fetched in parallel
        const [personRes, privateRes] = await Promise.all([
          personsRepository(connector.gateway)
            .get(id)
            .catch((err: unknown) => {
              console.error('Error fetching member:', err)
              return null
            }),
          isAdmin
            ? privateDetailsRepository(connector.gateway)
                .get(id)
                .then(
                  (data) => ({ data, failed: false }),
                  (err: unknown) => {
                    console.error('Error fetching private details:', err)
                    return { data: null, failed: true }
                  }
                )
            : Promise.resolve(null)
        ])

        if (!fetchGuard.isCurrent(token)) return
        if (!personRes) {
          throw new Error(t('memberLoadError'))
        }
        setPerson(personRes as Person)
        setPrivateData(isAdmin ? (privateRes?.data ?? {}) : null)
        setPrivateLoaded(!privateRes?.failed)
      } catch (err) {
        if (!fetchGuard.isCurrent(token)) return
        console.error('Error fetching member details:', err)
        setError(
          err instanceof Error && err.message ? err.message : t('systemError')
        )
      } finally {
        if (fetchGuard.isCurrent(token)) setLoading(false)
      }
    },
    [connector, fetchGuard, isAdmin, t]
  )

  // Sync state with URL parameter or create mode
  const syncModalState = useEffectEvent((memberId: string | null) => {
    let timeoutId: NodeJS.Timeout | null = null
    // The member changed or the modal closed: drop any fetch still running
    fetchGuard.invalidate()

    if (memberId) {
      timeoutId = setTimeout(() => {
        setIsEditing(false) // always start on detail view when opening
        fetchData(memberId)
      }, 0)
    } else if (showCreateMember) {
      timeoutId = setTimeout(() => {
        setIsEditing(false)
        setPerson(null)
        setPrivateData(null)
        setError(null)
      }, 0)
    } else {
      timeoutId = setTimeout(() => {
        setPerson(null)
        setPrivateData(null)
        setError(null)
        setIsEditing(false)
      }, 300)
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId)
    }
  })

  useEffect(() => {
    return syncModalState(memberId)
  }, [memberId, showCreateMember])

  // Called by MemberForm after a successful save
  const handleEditSuccess = (savedPersonId: string) => {
    // Clear stale data first so the loading state is shown while refetching
    setIsEditing(false)
    setPerson(null)
    setPrivateData(null)
    // The save went through the connector, which refreshes the lists behind the modal.
    fetchData(savedPersonId)
  }

  // Called by MemberForm after a successful CREATE
  const handleCreateSuccess = (savedPersonId: string) => {
    setShowCreateMember(false)
    // Open the detail modal for the new member
    setMemberModalId(savedPersonId)
  }

  // initialData for MemberForm — merge public + private
  const formInitialData = shownPerson
    ? withPrivateDetails(shownPerson, privateData)
    : undefined

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      {/* The height is fixed (90% of the screen, all of a phone's) so the box does
          not grow as the member, then the family and descendants, load: the
          content scrolls inside instead. */}
      <DialogContent
        closeLabel={null}
        aria-label={dialogLabel}
        className='flex h-full max-h-none w-full max-w-4xl flex-col overflow-hidden rounded-none border-0 p-0 before:hidden sm:h-[90dvh] sm:w-[calc(100%-3rem)] sm:rounded-lg'>
        <ModalHeaderActions
          isEditing={isEditing}
          canEdit={canEdit}
          person={shownPerson}
          onBack={() => leaveForm(() => setIsEditing(false))}
          onStartEdit={() => setIsEditing(true)}
          onClose={() => leaveForm(closeModal)}
        />

        <ModalBody
          loading={loading}
          error={error}
          isEditing={isEditing}
          showCreateMember={showCreateMember}
          person={shownPerson}
          privateData={privateData}
          privateLoaded={privateLoaded}
          formInitialData={formInitialData}
          isAdmin={isAdmin}
          canEdit={canEdit}
          onClose={closeModal}
          onEditSuccess={handleEditSuccess}
          onCreateSuccess={handleCreateSuccess}
          onEditCancel={() => setIsEditing(false)}
          leaveRef={leaveFormRef}
        />
      </DialogContent>
    </Dialog>
  )
}
