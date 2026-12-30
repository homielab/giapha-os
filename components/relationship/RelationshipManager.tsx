'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { CheckIcon, PencilIcon } from '@homielab/vui-react/icons'
import { useRouter } from 'next/navigation'
import { useCallback, useContext, useEffect, useRef, useState } from 'react'

import { FamilySkeleton } from '@/components/member/detail/MemberDetailSkeleton'
import {
  AvatarUrlProvider,
  useInAvatarUrlProvider
} from '@/context/AvatarUrlContext'
import { MemberListContext } from '@/context/memberListViewContext'
import { useMemberListView } from '@/context/useMemberListView'
import { NO_SIGNED_AVATAR_URLS } from '@/core/members/avatar'
import { Person } from '@/core/types'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  deleteRelationship,
  loadRelationshipData,
  signRelationshipAvatars
} from '@/services/relationships'
import { createLatestGuard } from '@/utils/latestOnly'
import { memberHref } from '@/utils/memberLinks'
import { RelationshipNotDeletedError } from '@/utils/writeErrors'

import AddRelationshipSection from './AddRelationshipSection'
import BulkAddChildrenSection from './BulkAddChildrenSection'
import DivorceDialog from './DivorceDialog'
import QuickAddSpouseSection from './QuickAddSpouseSection'
import RelationshipAddButtons from './RelationshipAddButtons'
import { relationshipControls } from './relationshipEditing'
import RelationshipErrorBanner from './RelationshipErrorBanner'
import RelationshipList from './RelationshipList'
import { EnrichedRelationship, RelationshipStats } from './relationshipTypes'

interface RelationshipManagerProps {
  person: Person
  isAdmin: boolean
  canEdit?: boolean
  onStatsLoaded?: (stats: RelationshipStats) => void
}

export default function RelationshipManager({
  person,
  isAdmin,
  canEdit = false,
  onStatsLoaded
}: RelationshipManagerProps) {
  const { t } = useI18n()
  const connector = useConnector()
  const memberListContext = useContext(MemberListContext)
  const { setMemberModalId } = useMemberListView()
  const router = useRouter()
  // A page that already signed every avatar (members list, kinship) shares
  // its URLs; alone (member page) the relatives' avatars are signed here.
  const inAvatarProvider = useInAvatarUrlProvider()

  const personId = person.id

  // If inside DashboardProvider → open modal; otherwise → navigate to full page
  const handlePersonClick = (id: string) => {
    if (memberListContext !== undefined) {
      setMemberModalId(id)
    } else {
      router.push(memberHref(id))
    }
  }

  const [relationships, setRelationships] = useState<EnrichedRelationship[]>([])
  const [signedAvatarUrls, setSignedAvatarUrls] = useState(
    NO_SIGNED_AVATAR_URLS
  )
  const [loading, setLoading] = useState(true)
  // Set when loading failed: show it with a retry instead of an empty list
  const [loadError, setLoadError] = useState<string | null>(null)
  // "Saved, but…" warning from the add forms
  const [saveWarning, setSaveWarning] = useState<string | null>(null)

  // Which admin form is open (mutually exclusive)
  const [isAdding, setIsAdding] = useState(false)
  const [isAddingBulk, setIsAddingBulk] = useState(false)
  const [isAddingSpouse, setIsAddingSpouse] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  // The marriage whose divorce is being recorded or changed
  const [divorceOf, setDivorceOf] = useState<EnrichedRelationship | null>(null)
  // The member whose add and delete controls are shown; another member starts closed
  const [editingFor, setEditingFor] = useState<string | null>(null)
  const editing = editingFor === personId
  const toggleRef = useRef<HTMLButtonElement>(null)
  const firstAddRef = useRef<HTMLButtonElement>(null)
  // The list an add or a delete started from: the control that had the focus
  // is gone, so the reloaded list hands it to the edit button, or to the
  // first add button when no relative is left.
  const focusAfterReload = useRef<EnrichedRelationship[] | null>(null)

  const closeForms = () => {
    setIsAdding(false)
    setIsAddingBulk(false)
    setIsAddingSpouse(false)
  }

  // Only the latest fetch may update the list: when the person changes, a
  // slow response for the previous one is dropped.
  const [fetchGuard] = useState(createLatestGuard)

  // Fetch relationships
  const fetchRelationships = useCallback(async () => {
    const token = fetchGuard.begin()
    try {
      const { relationships, stats } = await loadRelationshipData(
        connector.queries,
        personId,
        t
      )
      // Signed before the list shows, so no photo starts on `/api/avatar`.
      const signed = inAvatarProvider
        ? NO_SIGNED_AVATAR_URLS
        : await signRelationshipAvatars(connector.files, relationships)
      if (!fetchGuard.isCurrent(token)) return
      setRelationships(relationships)
      setSignedAvatarUrls(signed)
      setLoadError(null)
      onStatsLoaded?.(stats)
    } catch (err) {
      if (!fetchGuard.isCurrent(token)) return
      console.error('Error fetching relationships:', err)
      const message = (err as Error)?.message || String(err)
      setLoadError(t('relationshipsLoadError', { error: message }))
    } finally {
      if (fetchGuard.isCurrent(token)) setLoading(false)
    }
  }, [connector, fetchGuard, inAvatarProvider, personId, onStatsLoaded, t])

  useEffect(() => {
    const timeoutId = window.setTimeout(fetchRelationships, 0)
    return () => {
      window.clearTimeout(timeoutId)
      // Person changed or unmounted: ignore the fetch still running
      fetchGuard.invalidate()
    }
  }, [fetchGuard, fetchRelationships])

  const formOpen = isAdding || isAddingBulk || isAddingSpouse
  useEffect(() => {
    const before = focusAfterReload.current
    if (before === null || before === relationships) return
    focusAfterReload.current = null
    // A form still open (some children were not added) keeps the focus
    if (formOpen) return
    ;(toggleRef.current ?? firstAddRef.current)?.focus()
  }, [relationships, formOpen])

  const handleSaved = (warning?: string) => {
    setEditingFor(personId)
    setSaveWarning(warning ?? null)
    focusAfterReload.current = relationships
    fetchRelationships()
  }

  const handleDelete = async (relId: string) => {
    if (!confirm(t('confirmDeleteRelationship'))) return
    try {
      await deleteRelationship(connector.gateway, relId)
      focusAfterReload.current = relationships
      fetchRelationships()
    } catch (err: unknown) {
      const e = err as Error
      setDeleteError(
        err instanceof RelationshipNotDeletedError
          ? t('relationshipNotDeleted')
          : t('deleteRelationshipError', { error: e.message })
      )
      setTimeout(() => setDeleteError(null), 5000)
    }
  }

  const handleRetry = () => {
    setLoading(true)
    fetchRelationships()
  }

  if (loading)
    return (
      <div role='status'>
        <span className='sr-only'>{t('loadingFamilyInfo')}</span>
        <FamilySkeleton />
      </div>
    )

  if (loadError)
    return (
      <Alert
        tone='danger'
        live
        actions={
          <Button variant='secondary' size='sm' onClick={handleRetry}>
            {t('tryAgain')}
          </Button>
        }>
        {loadError}
      </Alert>
    )

  const { toggle, controls } = relationshipControls(
    canEdit,
    editing,
    relationships.length
  )

  const relationshipList = (
    <RelationshipList
      relationships={relationships}
      isAdmin={isAdmin && controls}
      canEdit={controls}
      onPersonClick={handlePersonClick}
      onDelete={handleDelete}
      onEditDivorce={setDivorceOf}
    />
  )

  return (
    <div className='space-y-6'>
      {toggle && (
        <div className='flex justify-end print:hidden'>
          <Button
            variant='secondary'
            size='sm'
            icon={
              editing ? (
                <CheckIcon className='block size-4' />
              ) : (
                <PencilIcon className='block size-4' />
              )
            }
            ref={toggleRef}
            onClick={() => {
              if (editing) closeForms()
              setEditingFor(editing ? null : personId)
            }}>
            {editing ? t('doneEditingRelationships') : t('editRelationships')}
          </Button>
        </div>
      )}

      {inAvatarProvider ? (
        relationshipList
      ) : (
        <AvatarUrlProvider signedUrls={signedAvatarUrls}>
          {relationshipList}
        </AvatarUrlProvider>
      )}

      {controls && divorceOf && (
        <DivorceDialog
          marriage={divorceOf}
          onClose={() => setDivorceOf(null)}
          onSaved={fetchRelationships}
        />
      )}

      {/* Add Buttons (Admin) */}
      {controls && !formOpen && (
        <RelationshipAddButtons
          firstButtonRef={firstAddRef}
          onAddRelation={() => setIsAdding(true)}
          onAddBulk={() => setIsAddingBulk(true)}
          onAddSpouse={() => setIsAddingSpouse(true)}
        />
      )}

      {controls &&
        saveWarning &&
        !isAdding &&
        !isAddingBulk &&
        !isAddingSpouse && (
          <RelationshipErrorBanner
            tone='warning'
            error={saveWarning}
            onDismiss={() => setSaveWarning(null)}
          />
        )}

      {controls &&
        deleteError &&
        !isAdding &&
        !isAddingBulk &&
        !isAddingSpouse && (
          <RelationshipErrorBanner
            error={deleteError}
            onDismiss={() => setDeleteError(null)}
          />
        )}

      {/* Add Form (Admin) */}
      {controls && (
        <AddRelationshipSection
          person={person}
          open={isAdding}
          onClose={() => setIsAdding(false)}
          onSaved={handleSaved}
        />
      )}

      {/* Bulk Add Children Form (Admin) */}
      {controls && (
        <BulkAddChildrenSection
          person={person}
          spouseOptions={relationships.filter((r) => r.direction === 'spouse')}
          open={isAddingBulk}
          onClose={() => setIsAddingBulk(false)}
          onSaved={handleSaved}
        />
      )}

      {/* Quick Add Spouse Form (Admin) */}
      {controls && (
        <QuickAddSpouseSection
          person={person}
          open={isAddingSpouse}
          onClose={() => setIsAddingSpouse(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
