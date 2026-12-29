'use client'

import { Button } from '@homielab/vui-react/button'
import { useEffect, useMemo, useState } from 'react'

import AddRelationshipForm, {
  PickerPerson
} from '@/components/relationship/AddRelationshipForm'
import RelationshipErrorBanner from '@/components/relationship/RelationshipErrorBanner'
import { PERSON_PICKER_FIELDS } from '@/core/members/personColumns'
import { searchPersons } from '@/core/members/search'
import { Person, RelationshipType } from '@/core/types'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { personsRepository } from '@/repositories'
import { addRelationshipWithTargetSync } from '@/services/relationships'
import {
  RELATIONSHIP_WARNING_KEYS,
  relationshipErrorKey,
  RelationshipValidationError,
  RelationshipWarningError
} from '@/utils/relationshipValidation'
import { PersonNotUpdatedError } from '@/utils/writeErrors'

interface AddRelationshipSectionProps {
  person: Person
  open: boolean
  onClose: () => void
  /** Called after saving; `warning` is set when only part of it succeeded. */
  onSaved: (warning?: string) => void
}

export default function AddRelationshipSection({
  person,
  open,
  onClose,
  onSaved
}: AddRelationshipSectionProps) {
  const { t } = useI18n()
  const connector = useConnector()
  const personId = person.id

  const [newRelType, setNewRelType] =
    useState<RelationshipType>('biological_child')
  const [newRelDirection, setNewRelDirection] = useState<
    'parent' | 'child' | 'spouse'
  >('parent')
  const [newRelNote, setNewRelNote] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [allPersons, setAllPersons] = useState<PickerPerson[]>([])
  const [recentMembers, setRecentMembers] = useState<PickerPerson[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // A link that only looks wrong: shown with a button to add it anyway.
  const [pendingWarning, setPendingWarning] = useState<string | null>(null)

  const showError = (message: string) => {
    setError(message)
    setTimeout(() => setError(null), 5000)
  }

  // The name list loads once per opening; typing filters it locally so
  // "nguyen van duc" finds "Nguyễn Văn Đức" (the database has no unaccent).
  useEffect(() => {
    if (!open) return
    let cancelled = false
    const load = async () => {
      setLoadError(null)
      const persons = personsRepository(connector.gateway)
      try {
        const [all, recent] = await Promise.all([
          persons.listByName(PERSON_PICKER_FIELDS, personId), // Exclude self
          persons.listNewest(10, PERSON_PICKER_FIELDS, personId)
        ])
        if (cancelled) return
        setAllPersons(all)
        setRecentMembers(recent)
      } catch (failure) {
        if (cancelled) return
        setLoadError(
          failure instanceof Error ? failure.message : String(failure)
        )
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [open, personId, connector, reloadKey])

  const searchResults = useMemo(
    () => (searchTerm.length < 2 ? [] : searchPersons(allPersons, searchTerm)),
    [allPersons, searchTerm]
  )

  const handleTargetSelect = (p: PickerPerson) => {
    setSelectedTargetId(p.id)
    setSearchTerm(p.full_name)
  }

  const handleSave = async (acceptWarnings = false) => {
    if (!selectedTargetId) return
    setProcessing(true)
    setError(null)
    setPendingWarning(null)

    try {
      const { targetUpdateError } = await addRelationshipWithTargetSync(
        connector.gateway,
        {
          personId,
          selectedTargetId,
          direction: newRelDirection,
          relType: newRelType,
          note: newRelNote,
          person,
          acceptWarnings
        }
      )

      onClose()
      onSaved(
        targetUpdateError
          ? t('relationshipSavedTargetNotUpdated', {
              error:
                targetUpdateError instanceof PersonNotUpdatedError
                  ? t('personNotUpdatedShort')
                  : targetUpdateError
            })
          : undefined
      )
    } catch (err: unknown) {
      if (err instanceof RelationshipWarningError) {
        setPendingWarning(t(RELATIONSHIP_WARNING_KEYS[err.issue]))
        return
      }
      if (err instanceof RelationshipValidationError) {
        showError(t(relationshipErrorKey(err.code)))
        return
      }
      const e = err as Error
      showError(t('relationshipAddError', { error: e.message }))
    } finally {
      setProcessing(false)
    }
  }

  if (!open) return null

  return (
    <>
      {loadError && (
        <RelationshipErrorBanner
          error={t('relationshipSearchLoadError', { error: loadError })}
          onDismiss={() => setReloadKey((k) => k + 1)}
        />
      )}
      {error && (
        <RelationshipErrorBanner
          error={error}
          onDismiss={() => setError(null)}
        />
      )}
      {pendingWarning && (
        <div className='flex items-center justify-between gap-3'>
          <div className='min-w-0 flex-1'>
            <RelationshipErrorBanner
              tone='warning'
              error={pendingWarning}
              onDismiss={() => setPendingWarning(null)}
            />
          </div>
          <Button
            variant='secondary'
            onClick={() => handleSave(true)}
            disabled={processing}
            className='mt-4 shrink-0'>
            {t('continueAction')}
          </Button>
        </div>
      )}
      <AddRelationshipForm
        newRelNote={newRelNote}
        onNoteChange={setNewRelNote}
        newRelDirection={newRelDirection}
        onDirectionChange={setNewRelDirection}
        newRelType={newRelType}
        onTypeChange={setNewRelType}
        searchTerm={searchTerm}
        onSearchTermChange={setSearchTerm}
        searchResults={searchResults}
        recentMembers={recentMembers}
        selectedTargetId={selectedTargetId}
        onTargetSelect={handleTargetSelect}
        processing={processing}
        onSave={() => handleSave()}
        onCancel={() => {
          onClose()
          setSelectedTargetId(null)
          setSearchTerm('')
          setNewRelNote('')
        }}
      />
    </>
  )
}
