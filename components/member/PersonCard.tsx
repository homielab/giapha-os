'use client'

import { Tag } from '@homielab/vui-react/tag'
import Image from 'next/image'
import { memo } from 'react'

import { memberDetailModal } from '@/components/lazyParts'
import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { useMemberListView } from '@/context/useMemberListView'
import { deathYearOf, lifeYearsLabel } from '@/core/members/memberSearch'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { preloadProps } from '@/lib/lazyPart'
import { getAvatarBg } from '@/utils/styleHelpers'

import DefaultAvatar from './DefaultAvatar'
import { FemaleIcon, MaleIcon } from './GenderIcons'

interface PersonCardProps {
  person: Person
  /** For lists that are not already grouped by generation. */
  showGeneration?: boolean
  /** Divorced from the person this card stands beside. */
  isDivorced?: boolean
}

function getGenderStyle(gender: string) {
  if (gender === 'male') return 'bg-info-soft text-info'
  if (gender === 'female') return 'bg-highlight-soft text-highlight'
  return 'bg-fill text-ink-muted'
}

function PersonAvatar({ person }: { person: Person }) {
  const { t } = useI18n()
  const avatarUrl = useAvatarUrl()
  return (
    <div className='relative shrink-0'>
      <div
        className={`flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-medium text-canvas sm:size-12 ${getAvatarBg(person.gender)} ${person.is_deceased ? 'opacity-70 grayscale' : ''}`}>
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
        className={`absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full ring-2 ring-raised ${getGenderStyle(person.gender)}`}>
        {person.gender === 'male' ? (
          <MaleIcon className='size-4' label={t('male')} />
        ) : person.gender === 'female' ? (
          <FemaleIcon className='size-4' label={t('female')} />
        ) : null}
      </div>
    </div>
  )
}

/** The quiet line under the name: years, place in the family, and what the years do not say. */
export function PersonDetails({
  person,
  showGeneration = false,
  isDivorced = false
}: PersonCardProps) {
  const { t } = useI18n()
  const place = person.is_in_law
    ? person.gender === 'male'
      ? t('inLawMale')
      : person.gender === 'female'
        ? t('inLawFemale')
        : t('inLawOther')
    : person.birth_order == null
      ? null
      : person.birth_order === 1
        ? t('firstChild')
        : t('nthChild', { count: person.birth_order })

  return (
    <span className='flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted'>
      <span>
        {lifeYearsLabel(person, '...')}
        {place && ` · ${place}`}
      </span>
      {showGeneration && person.generation != null && (
        <Tag>{t('generationLabel', { generation: person.generation })}</Tag>
      )}
      {person.is_deceased && deathYearOf(person) === null && (
        <Tag>{t('deceased')}</Tag>
      )}
      {isDivorced && <Tag>{t('divorced')}</Tag>}
    </span>
  )
}

/** One person as a button that opens their details; the box around it is the caller's. */
function PersonCard({ person, showGeneration, isDivorced }: PersonCardProps) {
  const { setMemberModalId } = useMemberListView()

  return (
    <button
      type='button'
      {...preloadProps(memberDetailModal)}
      onClick={() => setMemberModalId(person.id)}
      className='group flex h-full w-full cursor-pointer items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-fill focus-visible:-outline-offset-2 sm:px-4 sm:py-3'>
      <PersonAvatar person={person} />
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-base font-semibold text-ink transition-colors group-hover:text-primary'>
          {person.full_name}
        </span>
        <PersonDetails
          person={person}
          showGeneration={showGeneration}
          isDivorced={isDivorced}
        />
      </span>
    </button>
  )
}

export default memo(PersonCard)
