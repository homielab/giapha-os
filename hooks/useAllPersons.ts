'use client'

import { useCallback, useEffect, useState } from 'react'

import type { Gateway } from '@/connectors'
import { Person } from '@/core/types'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { personsRepository } from '@/repositories'

/** Loads every person for the export root picker; only the picker's columns are selected. */
export async function loadAllPersons(gateway: Gateway) {
  const rows = await personsRepository(gateway).listByBirthYear([
    'id',
    'full_name',
    'birth_year',
    'gender',
    'avatar_url',
    'generation'
  ])
  return rows as Person[]
}

interface AllPersons {
  persons: Person[]
  error: string | null
  loading: boolean
}

/** Nobody to pick while the list is read again: the people it held are gone. */
export function forgetPersons(state: AllPersons): AllPersons {
  return { ...state, persons: [], loading: true }
}

/**
 * Every person for export pickers. When loading fails, `persons` stays empty
 * and `error` is set, so a partial list is never offered as the whole family.
 * `reload()` reads the list again, for when the tree was replaced or added to; a load
 * still running from before is dropped, so it cannot overwrite the newer list.
 * `reload(true)` also empties the list at once, for a replaced tree: nobody of the
 * old one can be picked while the new one loads.
 */
export function useAllPersons() {
  const { gateway } = useConnector()
  const [state, setState] = useState<AllPersons>({
    persons: [],
    error: null,
    loading: true
  })
  const [round, setRound] = useState(0)
  const reload = useCallback((forget = false) => {
    if (forget) setState(forgetPersons)
    setRound((n) => n + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    loadAllPersons(gateway).then(
      (persons) => {
        if (!cancelled) setState({ persons, error: null, loading: false })
      },
      (error: unknown) => {
        if (cancelled) return
        const message = error instanceof Error ? error.message : String(error)
        setState({ persons: [], error: message, loading: false })
      }
    )
    return () => {
      cancelled = true
    }
  }, [gateway, round])

  return { ...state, reload }
}
