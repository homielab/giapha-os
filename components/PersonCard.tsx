'use client'

import Image from 'next/image'
import { memo } from 'react'

import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'
import { Person } from '@/types'
import { lifeYearsLabel } from '@/utils/memberSearch'
import { getAvatarBg } from '@/utils/styleHelpers'

import DefaultAvatar from './DefaultAvatar'
import { FemaleIcon, MaleIcon } from './GenderIcons'

interface PersonCardProps {
  person: Person
}

function getGenderStyle(gender: string) {
  if (gender === 'male') return 'bg-info-soft text-info'
  if (gender === 'female') return 'bg-highlight-soft text-highlight'
  return 'bg-sunken text-ink-muted'
}

function PersonAvatar({ person }: { person: Person }) {
  const { t } = useI18n()
  const avatarUrl = useAvatarUrl()
  return (
    <div className='relative'>
      <div
        className={`flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-medium text-canvas ring-2 ring-raised sm:size-16 ${getAvatarBg(person.gender)}`}>
        {avatarUrl(person.avatar_url) ? (
          <Image
            unoptimized
            src={avatarUrl(person.avatar_url)!}
            alt=''
            width={32}
            height={32}
            className='h-full w-full object-cover'
          />
        ) : (
          <DefaultAvatar gender={person.gender} size={32} />
        )}
      </div>
      <div
        className={`absolute right-0 bottom-0 flex size-5 items-center justify-center rounded-full ring-2 ring-raised ${getGenderStyle(person.gender)}`}>
        {person.gender === 'male' ? (
          <MaleIcon className='size-5' label={t('male')} />
        ) : person.gender === 'female' ? (
          <FemaleIcon className='size-5' label={t('female')} />
        ) : null}
      </div>
    </div>
  )
}

export function PersonBadges({
  person,
  isDeceased
}: {
  person: Person
  isDeceased: boolean
}) {
  const { t } = useI18n()

  if (!(
    isDeceased ||
    person.is_in_law ||
    (person.birth_order != null && !person.is_in_law) ||
    person.generation != null
  )) {
    return null
  }

  return (
    <div className='mt-2 flex shrink-0 flex-wrap items-center gap-1.5'>
      {person.is_in_law && (
        <span
          className='vui-tag'
          data-tone={
            person.gender === 'male'
              ? 'info'
              : person.gender === 'female'
                ? 'highlight'
                : undefined
          }>
          {person.gender === 'male'
            ? t('inLawMale')
            : person.gender === 'female'
              ? t('inLawFemale')
              : t('inLawOther')}
        </span>
      )}
      {person.birth_order != null && !person.is_in_law && (
        <span className='vui-tag'>
          {person.birth_order === 1
            ? t('firstChild')
            : t('nthChild', { count: person.birth_order })}
        </span>
      )}
      {person.generation != null && (
        <span className='vui-tag' data-tone='primary'>
          {t('generationLabel', { generation: person.generation })}
        </span>
      )}
      {isDeceased && <span className='vui-tag'>{t('deceased')}</span>}
    </div>
  )
}

function PersonCard({ person }: PersonCardProps) {
  const { setMemberModalId } = useMemberListView()

  const isDeceased = person.is_deceased

  return (
    <button
      type='button'
      onClick={() => setMemberModalId(person.id)}
      className={`group relative block w-full overflow-hidden rounded-lg border border-line bg-raised p-2 transition-colors hover:border-line-strong hover:bg-sunken sm:p-4 ${isDeceased ? 'opacity-80 grayscale-[0.3]' : ''}`}>
      <div className='flex items-center space-x-4'>
        <PersonAvatar person={person} />

        <div className='min-w-0 flex-1'>
          <h3 className='mb-1.5 truncate text-left text-base font-semibold text-ink transition-colors group-hover:text-primary'>
            {person.full_name}
          </h3>
          <p className='flex items-center gap-1.5 truncate text-sm text-ink-muted'>
            <svg
              className='size-4 shrink-0 text-ink-muted'
              aria-hidden='true'
              fill='none'
              viewBox='0 0 24 24'
              stroke='currentColor'>
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'
              />
            </svg>
            <span className='truncate'>
              {lifeYearsLabel({ ...person, is_deceased: isDeceased }, '...')}
            </span>
          </p>
          <PersonBadges person={person} isDeceased={isDeceased} />
        </div>
      </div>
    </button>
  )
}

export default memo(PersonCard)
