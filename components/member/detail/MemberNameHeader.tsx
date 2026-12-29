'use client'

import { Seal } from '@homielab/vui-react/seal'
import { m } from 'framer-motion'

import { itemVariants } from '@/components/member/detail/memberDetailShared'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberNameHeaderProps {
  person: Person
  fullName: string
  isDeceased: boolean
  /** `h1` on the member's own page; in a dialog the page behind has its own. */
  heading?: 'h1' | 'h2'
}

export default function MemberNameHeader({
  person,
  fullName,
  isDeceased,
  heading: Heading = 'h2'
}: MemberNameHeaderProps) {
  const { t } = useI18n()
  return (
    <m.div
      variants={itemVariants}
      className='flex flex-col items-start justify-between sm:flex-row sm:items-center'>
      <div>
        <Heading className='flex flex-wrap items-center gap-2 font-display text-2xl font-semibold text-ink sm:gap-3 sm:text-3xl'>
          {fullName}
          {isDeceased && (
            <span className='vui-tag font-sans whitespace-nowrap'>
              {t('deceased')}
            </span>
          )}
          {person.is_in_law && (
            <span
              className='vui-tag font-sans whitespace-nowrap'
              data-tone={
                person.gender === 'female'
                  ? 'highlight'
                  : person.gender === 'male'
                    ? 'info'
                    : undefined
              }>
              {person.gender === 'female'
                ? t('daughterInLaw')
                : person.gender === 'male'
                  ? t('sonInLaw')
                  : t('inLawOther')}
            </span>
          )}
          {person.birth_order != null && !person.is_in_law && (
            <span className='vui-tag font-sans whitespace-nowrap'>
              {person.birth_order === 1
                ? t('firstChild')
                : t('nthChild', { count: person.birth_order })}
            </span>
          )}
          {person.generation != null && (
            <span className='inline-flex items-center gap-1.5 font-sans text-sm font-medium whitespace-nowrap text-ink-muted'>
              {t('memberGenerationWord')}
              <Seal size='sm'>{person.generation}</Seal>
            </span>
          )}
        </Heading>
        {person.other_names && (
          <p className='mt-1.5 text-sm text-ink-muted'>
            {t('otherNames')}:{' '}
            <span className='font-medium text-ink'>{person.other_names}</span>
          </p>
        )}
      </div>
    </m.div>
  )
}
