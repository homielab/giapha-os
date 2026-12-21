'use client'

import { m } from 'framer-motion'

import { itemVariants } from '@/context/memberDetail/memberDetailShared'
import { useI18n } from '@/lib/i18n/useI18n'
import { Person } from '@/types'

interface MemberNameHeaderProps {
  person: Person
  fullName: string
  isDeceased: boolean
}

export default function MemberNameHeader({
  person,
  fullName,
  isDeceased
}: MemberNameHeaderProps) {
  const { t } = useI18n()
  return (
    <m.div
      variants={itemVariants}
      className='flex flex-col items-start justify-between sm:flex-row sm:items-center'>
      <div>
        <h1 className='flex flex-wrap items-center gap-2 font-display text-2xl font-semibold text-ink sm:gap-3 sm:text-3xl'>
          {fullName}
          {isDeceased && (
            <span className='rounded-md border border-line bg-sunken/50 px-2 py-0.5 font-sans text-sm font-medium whitespace-nowrap text-ink-muted sm:text-sm'>
              {t('deceased')}
            </span>
          )}
          {person.is_in_law && (
            <span
              className={`rounded-md border px-2 py-0.5 font-sans text-sm font-medium whitespace-nowrap sm:text-sm ${
                person.gender === 'female'
                  ? 'border-danger/30 bg-danger-soft/50 text-danger'
                  : person.gender === 'male'
                    ? 'border-info/30 bg-info-soft/50 text-info'
                    : 'border-line bg-canvas/50 text-ink'
              }`}>
              {person.gender === 'female'
                ? t('daughterInLaw')
                : person.gender === 'male'
                  ? t('sonInLaw')
                  : t('inLawOther')}
            </span>
          )}
          {person.birth_order != null && !person.is_in_law && (
            <span className='rounded-md border border-primary/30 bg-primary-soft/60 px-2 py-0.5 font-sans text-sm font-medium whitespace-nowrap text-primary sm:text-sm'>
              {person.birth_order === 1
                ? t('firstChild')
                : t('nthChild', { count: person.birth_order })}
            </span>
          )}
          {person.generation != null && (
            <span className='rounded-md border border-success/30 bg-success-soft/60 px-2 py-0.5 font-sans text-sm font-medium whitespace-nowrap text-success sm:text-sm'>
              {t('generationLabel', { generation: person.generation })}
            </span>
          )}
        </h1>
        {person.other_names && (
          <p className='mt-1.5 text-sm font-medium text-ink-muted italic sm:text-sm'>
            {t('otherNames')}:{' '}
            <span className='font-medium text-ink not-italic'>
              {person.other_names}
            </span>
          </p>
        )}
      </div>
    </m.div>
  )
}
