import { describe, expect, test } from 'bun:test'

import { ConnectorError } from '@/connectors'
import type { TranslationKey, TranslationValues } from '@/lib/i18n/messages'
import { LegacyRestoreError } from '@/services/backup'

import {
  appendFailureMessage,
  exportFailureMessage,
  mergeFailureMessage,
  restoreFailureMessage,
  restoreWarningMessage
} from './dataMessages'

// The key and its values instead of the words, so a change of copy breaks nothing here.
const t = (key: TranslationKey, values?: TranslationValues) =>
  values ? `${key}${JSON.stringify(values)}` : key

const missing = new ConnectorError('missing_procedure', 'no such function')

describe('what the data page says', () => {
  test('a failed export carries the reason', () => {
    expect(exportFailureMessage(new Error('down'), t)).toBe(
      'loadDataError{"error":"down"}'
    )
  })

  test('a rejected restore says nothing was changed, with the reason', () => {
    expect(restoreFailureMessage(new Error('bad row'), t)).toBe(
      'restoreTransactionError{"error":"bad row"}'
    )
    expect(restoreFailureMessage('refused', t)).toBe(
      'restoreTransactionError{"error":"refused"}'
    )
  })

  test('a step-by-step restore names the step it stopped at and asks for the upgrade', () => {
    expect(
      restoreFailureMessage(
        new LegacyRestoreError('delete', 'relationships', 0, new Error('x')),
        t
      )
    ).toBe(
      'deleteRelationshipsError{"chunk":0,"error":"x"} restoreUpgradeDatabase'
    )
    expect(
      restoreFailureMessage(
        new LegacyRestoreError('insert', 'persons', 3, new Error('y')),
        t
      )
    ).toBe('importPersonsError{"chunk":3,"error":"y"} restoreUpgradeDatabase')
  })

  test('a restore warns about an old database and about halls left out', () => {
    expect(
      restoreWarningMessage({ legacy: false, extrasRestored: true }, t)
    ).toBeUndefined()
    expect(
      restoreWarningMessage({ legacy: true, extrasRestored: true }, t)
    ).toBe('restoreUpgradeDatabase')
    expect(
      restoreWarningMessage({ legacy: true, extrasRestored: false }, t)
    ).toBe('restoreUpgradeDatabase backupExtrasNotRestored')
  })

  test('adding a file or merging on an old database asks for the upgrade', () => {
    expect(appendFailureMessage(missing, t)).toBe('appendImportUpgradeDatabase')
    expect(mergeFailureMessage(missing, t)).toBe('mergeUpgradeDatabase')
  })

  test('any other failure carries the reason', () => {
    expect(appendFailureMessage(new Error('down'), t)).toBe(
      'appendImportError{"error":"down"}'
    )
    expect(
      mergeFailureMessage(new ConnectorError('permission', 'not allowed'), t)
    ).toBe('mergeFailed{"error":"not allowed"}')
    expect(mergeFailureMessage(new TypeError('Failed to fetch'), t)).toBe(
      'mergeFailedGeneric'
    )
  })
})
