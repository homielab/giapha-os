'use client'

import { GitMergeIcon } from '@homielab/vui-react/icons'
import { AnimatePresence, m } from 'framer-motion'
import Link from 'next/link'

import { PersonNode } from '@/components/kinship/kinshipTypes'
import type {
  KinshipDescription,
  KinshipPathStep
} from '@/core/kinship/kinshipHelpers'
import { useI18n } from '@/lib/i18n/useI18n'
import { describeKinship, describePathStep } from '@/utils/kinshipText'
import { memberEditHref, memberHref } from '@/utils/memberLinks'

interface KinshipResultProps {
  /** Null until the reader has chosen that person. */
  personA: PersonNode | null
  personB: PersonNode | null
  result: {
    description: KinshipDescription
    aCallsB: string
    bCallsA: string
    pathLabels: KinshipPathStep[]
    hasAmbiguousTerm: boolean
    hasNeutralGender?: boolean
  } | null
}

/** A form of address stands out in its sentence. */
function Term({ term }: { term: string }) {
  return <strong className='font-semibold'>{term}</strong>
}

export default function KinshipResult({
  personA,
  personB,
  result
}: KinshipResultProps) {
  const { t } = useI18n()
  const unknown = result?.description.kind === 'none'
  const other = personB?.full_name ?? ''
  const youCall = result && !unknown && result.aCallsB && (
    <>
      {t('kinshipYouCall', { other })} <Term term={result.aCallsB} />
    </>
  )
  const callsYou = result && !unknown && result.bCallsA && (
    <>
      {t('kinshipCallsYou', { other })} <Term term={result.bCallsA} />
    </>
  )
  return (
    <div className='space-y-4'>
      {/* On the page before anyone is chosen, so a screen reader hears the
          first answer and each new one. The
          answer is one sentence; personA is the reader ("I am"). */}
      <div className='space-y-1' aria-live='polite' aria-atomic='true'>
        {!personA || !personB ? (
          <p className='text-sm text-ink-muted'>{t('chooseTwoMembers')}</p>
        ) : result === null ? (
          <p className='text-sm text-ink-muted'>
            {t('chooseDifferentMembers')}
          </p>
        ) : (
          <>
            <p className='text-base leading-relaxed text-ink'>
              {youCall || callsYou ? (
                <>
                  {youCall}
                  {youCall && callsYou && ', '}
                  {callsYou}.
                </>
              ) : (
                t(
                  unknown ? 'kinshipSentenceUnknown' : 'kinshipSentenceNoTerm',
                  {
                    other
                  }
                )
              )}
            </p>
            <p className='text-sm text-ink-muted'>
              {describeKinship(result.description, t)}
            </p>
          </>
        )}
      </div>
      <AnimatePresence mode='wait'>
        {personA && personB && result !== null && (
          <m.div
            key={`${personA.id}-${personB.id}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className='space-y-4 empty:hidden'>
            {/* Path info */}
            {result.pathLabels.length > 0 && (
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.25 }}
                className='rounded-lg bg-fill px-4 py-4 sm:px-6 sm:py-5'>
                <div className='mb-4 flex items-center gap-2'>
                  <GitMergeIcon
                    className='size-4 text-ink-muted'
                    aria-hidden='true'
                  />
                  <p className='text-sm font-medium text-ink-muted'>
                    {t('relationPathAnalysis')}
                  </p>
                </div>
                <div className='space-y-4'>
                  {result.pathLabels.map((step, i) => (
                    <div
                      key={describePathStep(step, t)}
                      className='flex items-start gap-4'>
                      <div className='mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-line bg-raised'>
                        <span className='text-sm font-medium text-ink-muted'>
                          {i + 1}
                        </span>
                      </div>
                      <p className='pt-1 text-sm leading-relaxed text-ink-muted'>
                        {describePathStep(step, t)}
                      </p>
                    </div>
                  ))}
                </div>
              </m.div>
            )}

            {/* Who is older is unknown: say whose data would settle it */}
            {result.description.uncertain &&
              result.description.uncertainPeople && (
                <p className='vui-alert text-sm' data-tone='accent'>
                  <span className='vui-alert-text text-sm'>
                    {t('kinshipUncertainHint')}{' '}
                    {result.description.uncertainPeople.map((person, i) => (
                      <span key={person.id}>
                        {i > 0 && ` ${t('kinshipUncertainOr')} `}
                        <Link
                          href={memberEditHref(person.id)}
                          className='font-medium text-primary underline'>
                          {person.name}
                        </Link>
                      </span>
                    ))}
                    .
                  </span>
                </p>
              )}

            {/* Spouse of an ancestor, not linked as parent: where to fix it */}
            {result.description.kind === 'spouseOfAncestor' && (
              <p className='vui-alert text-sm' data-tone='accent'>
                <span className='vui-alert-text text-sm'>
                  {t('kinshipSpouseOfAncestorHint')}{' '}
                  <Link
                    href={memberHref(result.description.child.id)}
                    className='font-medium text-primary underline'>
                    {result.description.child.name}
                  </Link>
                  .
                </span>
              </p>
            )}

            {/* Gender 'other': why the term lists both forms */}
            {result.hasNeutralGender && (
              <p className='px-1 text-sm text-ink-muted'>
                {t('kinshipNeutralGenderHint')}
              </p>
            )}

            {/* Disclaimer for ambiguous terms */}
            {result.hasAmbiguousTerm && (
              <p className='px-1 text-sm text-ink-muted italic'>
                {t('kinshipDisclaimer')}
              </p>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
