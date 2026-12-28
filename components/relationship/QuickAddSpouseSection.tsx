'use client'

import { useState } from 'react'

import QuickAddSpouseForm from '@/components/relationship/QuickAddSpouseForm'
import RelationshipErrorBanner from '@/components/relationship/RelationshipErrorBanner'
import { TextTooLongError } from '@/core/members/limits'
import { Person } from '@/core/types'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { createSpouseWithMarriage } from '@/services/relationships'
import {
  relationshipErrorKey,
  RelationshipValidationError
} from '@/utils/relationshipValidation'
import { PersonNotCreatedError, PersonOrphanedError } from '@/utils/writeErrors'

interface QuickAddSpouseSectionProps {
  person: Person
  open: boolean
  onClose: () => void
  onSaved: () => void
}

export default function QuickAddSpouseSection({
  person,
  open,
  onClose,
  onSaved
}: QuickAddSpouseSectionProps) {
  const { t } = useI18n()
  const connector = useConnector()

  const [newSpouseName, setNewSpouseName] = useState('')
  const [newSpouseBirthYear, setNewSpouseBirthYear] = useState('')
  const [newSpouseNote, setNewSpouseNote] = useState('')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Stays until dismissed: the new person exists but is not linked.
  const [orphanError, setOrphanError] = useState<string | null>(null)

  const showError = (message: string) => {
    setError(message)
    setTimeout(() => setError(null), 5000)
  }

  const resetForm = () => {
    setNewSpouseName('')
    setNewSpouseBirthYear('')
    setNewSpouseNote('')
  }

  const handleSave = async () => {
    if (!newSpouseName.trim()) {
      showError(t('spouseNameRequired'))
      return
    }

    setProcessing(true)
    setError(null)
    setOrphanError(null)
    try {
      await createSpouseWithMarriage(connector.gateway, {
        person,
        name: newSpouseName,
        birthYear: newSpouseBirthYear,
        note: newSpouseNote
      })

      onClose()
      onSaved()
    } catch (err: unknown) {
      if (err instanceof TextTooLongError) {
        showError(t('textTooLong', { field: t(err.label), max: err.max }))
      } else if (err instanceof RelationshipValidationError) {
        showError(t(relationshipErrorKey(err.code)))
      } else if (err instanceof PersonOrphanedError) {
        setOrphanError(
          t('spouseAddOrphaned', {
            name: newSpouseName.trim(),
            error: err.reason
          })
        )
        resetForm()
      } else if (err instanceof PersonNotCreatedError) {
        showError(t('personNotCreated'))
      } else {
        const e = err as Error
        showError(t('spouseAddError', { error: e.message }))
      }
    } finally {
      setProcessing(false)
    }
  }

  if (!open) return null

  return (
    <>
      {orphanError && (
        <RelationshipErrorBanner
          error={orphanError}
          onDismiss={() => setOrphanError(null)}
        />
      )}
      <QuickAddSpouseForm
        personGender={person.gender}
        newSpouseName={newSpouseName}
        onNameChange={setNewSpouseName}
        newSpouseBirthYear={newSpouseBirthYear}
        onBirthYearChange={setNewSpouseBirthYear}
        newSpouseNote={newSpouseNote}
        onNoteChange={setNewSpouseNote}
        processing={processing}
        error={error}
        onSave={handleSave}
        onCancel={() => {
          onClose()
          setOrphanError(null)
          resetForm()
        }}
      />
    </>
  )
}
