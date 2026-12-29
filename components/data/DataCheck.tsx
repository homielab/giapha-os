'use client'

import { ShieldCheckIcon } from '@homielab/vui-react/icons'
import Link from 'next/link'
import { useState } from 'react'

import { DataRow } from '@/components/data/DataTool'
import ImportStatusMessage from '@/components/data/ImportStatusMessage'
import { useConnector } from '@/lib/data/ConnectorProvider'
import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'
import { checkTreeData, type DataCheckResult } from '@/services/checks'
import { DATA_CHECK_KINDS, type DataCheckFinding } from '@/utils/dataChecks'
import { memberHref } from '@/utils/memberLinks'

const KIND_TITLES = {
  deathBeforeBirth: 'dataCheckKindDeathBeforeBirth',
  bornAfterMotherDeath: 'dataCheckKindBornAfterMotherDeath',
  fatherDiedBeforeBirth: 'dataCheckKindFatherDiedBeforeBirth',
  parentTooYoung: 'dataCheckKindParentTooYoung',
  parentTooOld: 'dataCheckKindParentTooOld',
  futureDate: 'dataCheckKindFutureDate',
  implausibleAge: 'dataCheckKindImplausibleAge',
  duplicateRelationship: 'dataCheckKindDuplicateRelationship',
  tooManyParents: 'dataCheckKindTooManyParents',
  singleParentWithSpouse: 'dataCheckKindSingleParentWithSpouse',
  marriageWithRelative: 'dataCheckKindMarriageWithRelative',
  marriageAfterDeath: 'dataCheckKindMarriageAfterDeath',
  parentChildLoop: 'dataCheckKindParentChildLoop',
  selfLink: 'dataCheckKindSelfLink',
  generationMismatch: 'dataCheckKindGenerationMismatch',
  birthOrderConflict: 'dataCheckKindBirthOrderConflict',
  isolatedPerson: 'dataCheckKindIsolatedPerson',
  missingBirthYear: 'dataCheckKindMissingBirthYear',
  missingDeathYear: 'dataCheckKindMissingDeathYear',
  deceasedFlagMissing: 'dataCheckKindDeceasedFlagMissing',
  missingGender: 'dataCheckKindMissingGender'
} as const satisfies Record<(typeof DATA_CHECK_KINDS)[number], TranslationKey>

function messageKey(f: DataCheckFinding): TranslationKey {
  switch (f.kind) {
    case 'deathBeforeBirth':
      return 'dataCheckDeathBeforeBirth'
    case 'bornAfterMotherDeath':
      return 'dataCheckBornAfterMotherDeath'
    case 'fatherDiedBeforeBirth':
      return 'dataCheckFatherDiedBeforeBirth'
    case 'parentTooYoung':
    case 'parentTooOld':
      return 'dataCheckParentAge'
    case 'futureDate':
      return f.params.field === 'death'
        ? 'dataCheckFutureDeath'
        : 'dataCheckFutureBirth'
    case 'implausibleAge':
      return f.params.field === 'death'
        ? 'dataCheckDiedTooOld'
        : 'dataCheckLivingTooOld'
    case 'duplicateRelationship':
      return f.params.type === 'marriage'
        ? 'dataCheckDuplicateMarriage'
        : 'dataCheckDuplicateChild'
    case 'tooManyParents':
      return 'dataCheckTooManyParents'
    case 'singleParentWithSpouse':
      return 'dataCheckSingleParentWithSpouse'
    case 'marriageWithRelative':
      return f.params.relation === 'parent'
        ? 'dataCheckMarriageParent'
        : 'dataCheckMarriageSibling'
    case 'marriageAfterDeath':
      return 'dataCheckMarriageAfterDeath'
    case 'parentChildLoop':
      return 'dataCheckParentChildLoop'
    case 'selfLink':
      return f.params.type === 'marriage'
        ? 'dataCheckSelfMarriage'
        : 'dataCheckSelfChild'
    case 'generationMismatch':
      return 'dataCheckGenerationMismatch'
    case 'birthOrderConflict':
      return f.params.type === 'same'
        ? 'dataCheckBirthOrderSame'
        : 'dataCheckBirthOrderReversed'
    case 'isolatedPerson':
      return 'dataCheckIsolatedPerson'
    case 'missingBirthYear':
    case 'missingDeathYear':
    case 'deceasedFlagMissing':
    case 'missingGender':
      return 'dataCheckMissingPerson'
  }
}

export default function DataCheck() {
  const { t } = useI18n()
  const { gateway } = useConnector()
  const [result, setResult] = useState<DataCheckResult | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRun = async () => {
    setIsRunning(true)
    setError(null)
    try {
      setResult(await checkTreeData(gateway))
    } catch (error: unknown) {
      console.error('Cannot check the tree:', error)
      setResult(null)
      setError(t('dataCheckFailed'))
    } finally {
      setIsRunning(false)
    }
  }

  const total = result
    ? Object.values(result.counts).reduce((sum, n) => sum + n, 0)
    : 0

  return (
    <DataRow
      icon={ShieldCheckIcon}
      title={t('dataCheckTitle')}
      description={t('dataCheckDescription')}
      details={[
        t('dataCheckDetailDates'),
        t('dataCheckDetailRelationships'),
        t('dataCheckDetailMissing'),
        t('dataCheckDetailViewOnly')
      ]}
      action={
        <button
          type='button'
          onClick={handleRun}
          disabled={isRunning}
          aria-label={isRunning ? undefined : t('dataCheckRun')}
          className='vui-btn'
          data-variant='secondary'>
          {isRunning ? t('dataCheckRunning') : t('dataToolCheck')}
        </button>
      }>
      {error && (
        <div className='mt-4'>
          <ImportStatusMessage status={{ type: 'error', message: error }} />
        </div>
      )}

      {result && (
        <div className='mt-4 space-y-3'>
          {total === 0 ? (
            <p className='text-sm text-ink-muted'>{t('dataCheckNone')}</p>
          ) : (
            <>
              <p className='text-sm text-ink-muted'>
                {t('dataCheckFound', { count: total })}
              </p>
              <div className='max-h-96 space-y-3 overflow-auto'>
                {DATA_CHECK_KINDS.map((kind) => {
                  const items = result.findings.filter((f) => f.kind === kind)
                  if (items.length === 0) return null
                  return (
                    <section
                      key={kind}
                      className='overflow-hidden rounded-lg border border-line'>
                      <h4 className='border-b border-line bg-fill px-4 py-2 text-sm font-medium text-ink'>
                        {t(KIND_TITLES[kind])} ({result.counts[kind]})
                      </h4>
                      <ul className='divide-y divide-line text-sm'>
                        {items.map((f, i) => (
                          <li
                            key={`${f.people.map((p) => p.id).join('-')}-${i}`}
                            className='flex flex-wrap items-center justify-between gap-2 px-4 py-2'>
                            <span className='text-ink'>
                              {t(messageKey(f), f.params)}
                            </span>
                            <span className='flex gap-3 whitespace-nowrap'>
                              {f.people.map((p) => (
                                <Link
                                  key={p.id}
                                  href={memberHref(p.id)}
                                  target='_blank'
                                  rel='noopener'
                                  aria-label={`${t('dataCheckOpen')}: ${p.name}`}
                                  className='font-medium text-primary hover:underline'>
                                  {f.people.length > 1
                                    ? p.name
                                    : t('dataCheckOpen')}
                                </Link>
                              ))}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {result.counts[kind] > items.length && (
                        <p className='border-t border-line px-4 py-2 text-sm text-ink-muted'>
                          {t('dataCheckLimited', { shown: items.length })}
                        </p>
                      )}
                    </section>
                  )
                })}
              </div>
            </>
          )}
        </div>
      )}
    </DataRow>
  )
}
