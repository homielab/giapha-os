'use client'

import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  PencilIcon,
  XIcon
} from '@homielab/vui-react/icons'
import { AnimatePresence, m } from 'framer-motion'
import Link from 'next/link'
import {
  ReactNode,
  useCallback,
  useEffect,
  useEffectEvent,
  useState
} from 'react'

import { useUser } from '@/components/layout/UserProvider'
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
import { useModalA11y } from '@/hooks/useModalA11y'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { personsRepository, privateDetailsRepository } from '@/repositories'
import { createLatestGuard } from '@/utils/latestOnly'
import { memberHref } from '@/utils/memberLinks'
import { shouldCloseMemberModalOnEscape } from '@/utils/memberModalEscape'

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
        <button
          type='button'
          onClick={onBack}
          className='vui-btn shrink-0'
          data-variant='secondary'
          aria-label={t('backToPrevious')}>
          <ArrowLeftIcon className='size-4' aria-hidden='true' />
          <span className='hidden sm:inline'>{t('backToPrevious')}</span>
        </button>
      ) : (
        person && (
          <>
            {/* Every role; the new URL has no memberModalId, so the modal closes */}
            <ViewOnTreeLink
              personId={person.id}
              className='vui-btn'
              data-variant='secondary'
              compact
            />
            {canEdit && (
              <>
                <Link
                  href={memberHref(person.id)}
                  className='vui-btn'
                  data-variant='secondary'
                  aria-label={t('view')}>
                  <ExternalLinkIcon className='size-4' aria-hidden='true' />
                  <span className='hidden sm:inline'>{t('view')}</span>
                </Link>
                <button
                  type='button'
                  onClick={onStartEdit}
                  className='vui-btn'
                  data-variant='secondary'
                  aria-label={t('editMember')}>
                  <PencilIcon className='size-4' aria-hidden='true' />
                  <span className='hidden sm:inline'>{t('editMember')}</span>
                </button>
              </>
            )}
          </>
        )
      )}
      <button
        type='button'
        onClick={onClose}
        className='vui-btn'
        data-variant='secondary'
        data-icon
        title={t('close')}
        aria-label={t('close')}>
        <XIcon className='size-5' aria-hidden='true' />
      </button>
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
  onEditCancel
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
      />
    )
  } else if (showCreateMember) {
    panel = (
      <CreatePanel
        isAdmin={isAdmin}
        onSuccess={onCreateSuccess}
        onCancel={onClose}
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

  // Escape closes the detail view, not a form being edited (see the helper)
  const dialogRef = useModalA11y(() => {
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
    <AnimatePresence>
      {isOpen && (
        <m.dialog
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          ref={dialogRef}
          aria-label={dialogLabel}
          className='items-center justify-center outline-none open:flex sm:p-6'>
          {/* Backdrop scrim, also behind a form being edited */}
          <div className='absolute inset-0 bg-scrim/60' aria-hidden='true' />
          {/* Click-away backdrop (disabled while editing/creating to avoid accidental close) */}
          {!isEditing && !showCreateMember && (
            <button
              type='button'
              aria-label={t('close')}
              className='absolute inset-0 cursor-pointer bg-transparent'
              onClick={closeModal}
            />
          )}

          {/* Modal Content */}
          {/* One short open/close: opacity and a 2% scale, both on the
              compositor. No layout animation: the dialog grows when the
              member loads and must not stretch while doing so. The height is
              fixed (90% of the screen) so the dialog does not grow as the
              member, then the family and descendants, load: the content
              scrolls inside instead. */}
          <m.div
            initial={{ scale: 0.98, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className='relative flex h-full w-full max-w-4xl flex-col overflow-hidden bg-raised shadow-md [--vui-focus-gap:var(--vui-color-bg-raised)] sm:h-[90dvh] sm:rounded-lg'>
            <ModalHeaderActions
              isEditing={isEditing}
              canEdit={canEdit}
              person={shownPerson}
              onBack={() => setIsEditing(false)}
              onStartEdit={() => setIsEditing(true)}
              onClose={closeModal}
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
            />
          </m.div>
        </m.dialog>
      )}
    </AnimatePresence>
  )
}
