'use client'

import { LeafIcon, MapPinIcon } from '@homielab/vui-react/icons'
import { m } from 'framer-motion'

import MemberDescendantsCard from '@/components/member/detail/MemberDescendantsCard'
import {
  itemVariants,
  RelationshipStats
} from '@/components/member/detail/memberDetailShared'
import { DescendantsSkeleton } from '@/components/member/detail/MemberDetailSkeleton'
import { isStoredLunarLeap } from '@/core/tree/bookFacts'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  calculateAge,
  formatDisplayDate,
  formatLunarDate,
  getLunarDateString,
  getSolarDateString,
  getZodiacAnimal,
  getZodiacSign
} from '@/utils/dateHelpers'

interface MemberInfoCardsProps {
  person: Person
  isDeceased: boolean
  relStats: RelationshipStats | null
}

function BirthCard({
  person,
  isDeceased
}: {
  person: Person
  isDeceased: boolean
}) {
  const { t } = useI18n()
  const age = isDeceased
    ? null
    : calculateAge(
        person.birth_year,
        person.birth_month,
        person.birth_day,
        null,
        null,
        null,
        false
      )
  return (
    <m.div variants={itemVariants} className='vui-card p-4'>
      <div className='mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1'>
        <div className='flex items-center gap-2'>
          <span
            className='size-2 rounded-full bg-success'
            aria-hidden='true'></span>
          <h3 className='text-base font-semibold text-ink-muted'>
            {t('birth')}
          </h3>
        </div>
        <div className='flex flex-wrap items-center gap-1'>
          {person.birth_year &&
            getZodiacAnimal(
              person.birth_year,
              person.birth_month,
              person.birth_day
            ) && (
              <span className='vui-tag whitespace-nowrap' data-tone='accent'>
                {t('zodiacAge')}{' '}
                {t(
                  getZodiacAnimal(
                    person.birth_year,
                    person.birth_month,
                    person.birth_day
                  )!
                )}
              </span>
            )}
          {person.birth_day &&
            person.birth_month &&
            getZodiacSign(person.birth_day, person.birth_month) && (
              <span className='vui-tag whitespace-nowrap'>
                {t(getZodiacSign(person.birth_day, person.birth_month)!)}
              </span>
            )}
        </div>
      </div>
      <div className='space-y-1.5 border-l-2 border-line pl-4'>
        <p className='text-sm font-medium text-ink'>
          {formatDisplayDate(
            person.birth_year,
            person.birth_month,
            person.birth_day,
            t
          )}{' '}
          {age && (
            <span className='font-medium whitespace-nowrap text-ink-muted'>
              · {t('yearsOld', { count: age.age })}
            </span>
          )}
        </p>
        {(person.birth_year || person.birth_month || person.birth_day) && (
          <p className='flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
            <span className='vui-tag shrink-0 whitespace-nowrap'>
              {t('lunar')}
            </span>
            {getLunarDateString(
              person.birth_year,
              person.birth_month,
              person.birth_day,
              t
            ) || t('unknownDate')}
          </p>
        )}
      </div>
    </m.div>
  )
}

function DeathCard({ person }: { person: Person }) {
  const { t } = useI18n()
  const burialPlace = person.burial_place?.trim()
  return (
    <m.div variants={itemVariants} className='vui-card p-4'>
      <div className='mb-2 flex items-center gap-2'>
        <span
          className='size-2 rounded-full bg-line-strong'
          aria-hidden='true'></span>
        <h3 className='text-base font-semibold text-ink-muted'>{t('death')}</h3>
      </div>
      <div className='space-y-1.5 border-l-2 border-line pl-4'>
        <p className='text-sm font-medium text-ink'>
          {person.death_day || person.death_month || person.death_year
            ? formatDisplayDate(
                person.death_year,
                person.death_month,
                person.death_day,
                t
              )
            : getSolarDateString(
                person.death_lunar_year,
                person.death_lunar_month,
                person.death_lunar_day,
                t
              ) || t('unknownDate')}
        </p>
        {(person.death_year ||
          person.death_month ||
          person.death_day ||
          person.death_lunar_year ||
          person.death_lunar_month ||
          person.death_lunar_day) && (
          <p className='flex items-center gap-1.5 text-sm font-medium text-ink-muted'>
            <span className='vui-tag shrink-0 whitespace-nowrap'>
              {t('lunar')}
            </span>
            {person.death_lunar_day ||
            person.death_lunar_month ||
            person.death_lunar_year
              ? formatLunarDate(
                  {
                    day: person.death_lunar_day,
                    month: person.death_lunar_month,
                    year: person.death_lunar_year,
                    leap: isStoredLunarLeap(person)
                  },
                  t
                ) || t('unknownDate')
              : getLunarDateString(
                  person.death_year,
                  person.death_month,
                  person.death_day,
                  t
                ) || t('unknownDate')}
          </p>
        )}
        {burialPlace && (
          <p className='flex items-start gap-1.5 text-sm font-medium text-ink-muted'>
            <MapPinIcon
              className='mt-0.5 size-3.5 shrink-0 text-ink-muted'
              aria-hidden='true'
            />
            <span>
              <span className='text-ink-muted'>{t('burialPlace')}:</span>{' '}
              {burialPlace}
            </span>
          </p>
        )}
      </div>
    </m.div>
  )
}

function AgeCard({
  person,
  isDeceased
}: {
  person: Person
  isDeceased: boolean
}) {
  const { t } = useI18n()
  const ageData = calculateAge(
    person.birth_year,
    person.birth_month,
    person.birth_day,
    person.death_year,
    person.death_month,
    person.death_day,
    isDeceased,
    undefined,
    {
      year: person.death_lunar_year,
      month: person.death_lunar_month,
      day: person.death_lunar_day
    }
  )
  if (!ageData) return null
  return (
    <m.div
      variants={itemVariants}
      className='vui-card flex flex-col justify-center p-4'>
      <div className='mb-1.5 flex items-center gap-2'>
        <LeafIcon className='size-4 text-ink-muted' aria-hidden='true' />
        <p className='text-sm font-medium text-ink-muted'>
          {ageData.isDeceased
            ? ageData.age >= 60
              ? t('longevity')
              : t('livedYears')
            : t('zodiacAge')}
        </p>
      </div>
      <div className='pl-6'>
        <p className='font-display text-heading font-semibold text-ink'>
          {ageData.age}
          <span className='ml-1.5 font-sans text-sm font-medium text-ink-muted'>
            {t('yearsOldLabel')}
          </span>
        </p>
      </div>
    </m.div>
  )
}

export default function MemberInfoCards({
  person,
  isDeceased,
  relStats
}: MemberInfoCardsProps) {
  return (
    <div className='mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3'>
      <BirthCard person={person} isDeceased={isDeceased} />
      {isDeceased && <DeathCard person={person} />}
      {isDeceased && <AgeCard person={person} isDeceased={isDeceased} />}
      {/* Placeholder while the family loads; it goes away for a member
          without descendants. */}
      {!relStats && <DescendantsSkeleton />}
      {relStats &&
        (relStats.biologicalChildren > 0 ||
          relStats.sonInLaw > 0 ||
          relStats.daughterInLaw > 0 ||
          relStats.paternalGrandchildren > 0 ||
          relStats.maternalGrandchildren > 0) && (
          <MemberDescendantsCard relStats={relStats} />
        )}
    </div>
  )
}
