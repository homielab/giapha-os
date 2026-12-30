'use client'

import Image from 'next/image'
import { memo } from 'react'

import { memberDetailModal } from '@/components/lazyParts'
import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { useMemberListView } from '@/context/useMemberListView'
import { deathYearOf } from '@/core/members/memberSearch'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { preloadProps } from '@/lib/lazyPart'
import { getAvatarBg } from '@/utils/styleHelpers'

import DefaultAvatar from '../member/DefaultAvatar'

interface FamilyNodeCardProps {
  person: Person
  role?: string // e.g., "Chồng", "Vợ"
  note?: string | null
  onClickCard?: () => void
  onClickName?: (e: React.MouseEvent) => void
  isRingVisible?: boolean
  /** A former spouse of the person whose row this card is in. */
  isDivorced?: boolean
  level: number
}

function PersonAvatar({ person }: { person: Person }) {
  const avatarUrl = useAvatarUrl()
  return (
    <div className='relative z-10 mb-1.5 sm:mb-2'>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm text-canvas ring-2 ring-raised sm:h-12 sm:w-12 md:h-14 md:w-14 ${getAvatarBg(person.gender)} ${person.is_deceased ? 'grayscale' : ''}`}>
        {avatarUrl(person.avatar_url) ? (
          <Image
            unoptimized
            src={avatarUrl(person.avatar_url)!}
            alt=''
            className='h-full w-full object-cover'
            width={64}
            height={64}
          />
        ) : (
          <DefaultAvatar gender={person.gender} size={64} />
        )}
      </div>
    </div>
  )
}

function PersonName({
  person,
  showAvatar,
  onClickName
}: {
  person: Person
  showAvatar: boolean
  onClickName?: (e: React.MouseEvent) => void
}) {
  const nameText = showAvatar
    ? person.full_name
    : person.full_name.split(' ').map((word, i) => (
        <span key={`${word}-${i}`} className='block'>
          {word}
        </span>
      ))

  if (onClickName) {
    return (
      <button
        type='button'
        className='cursor-pointer text-center text-sm leading-tight font-medium text-ink transition-colors group-hover:text-primary hover:underline'
        title={person.full_name}
        onClick={(e) => {
          e.stopPropagation()
          e.preventDefault()
          onClickName(e)
        }}>
        {nameText}
      </button>
    )
  }

  return (
    <div
      className='cursor-pointer text-center text-sm leading-tight font-medium text-ink transition-colors group-hover:text-primary'
      title={person.full_name}>
      {nameText}
    </div>
  )
}

/**
 * The line under a deceased person's name, so it shows without colour: the
 * years when the year of death is known, else the word. Stacked when the
 * names are stacked (no avatars). Beside an avatar the two years share a line
 * only where the card is wide enough; on a narrow card (phones) the year of
 * death moves to a second line instead of running over the next card.
 */
function LifeYears({ person, stacked }: { person: Person; stacked: boolean }) {
  const { t } = useI18n()
  const death = deathYearOf(person)
  const birth = person.birth_year || '...'
  const part = `whitespace-nowrap ${stacked ? 'block' : 'inline-block'}`
  return (
    <span className='max-w-full text-center text-small leading-tight text-ink-muted'>
      {death === null ? (
        t('deceased')
      ) : (
        <>
          <span className={part}>{birth}</span>{' '}
          <span className={part}>→ {death}</span>
        </>
      )}
    </span>
  )
}

function CornerBadge({ symbol }: { symbol: string }) {
  return (
    <div className='absolute top-[15%] -left-2.5 z-100 flex size-5 items-center justify-center rounded-full border border-line bg-raised text-sm font-medium text-ink-muted sm:-left-3.5 sm:size-6'>
      <span className='leading-none'>{symbol}</span>
    </div>
  )
}

function FamilyNodeCard({
  person,
  onClickCard,
  onClickName,
  isRingVisible = false,
  isDivorced = false
}: FamilyNodeCardProps) {
  const { t } = useI18n()
  const { showAvatar, setMemberModalId } = useMemberListView()

  const isDeceased = person.is_deceased

  // The room under "Đã ly hôn" keeps it clear of the row's +/- button.
  const content = (
    <div
      className={`group relative flex h-full flex-col items-center justify-start rounded-lg px-1 pt-2 transition-colors hover:bg-fill ${isDivorced ? 'pb-4' : 'pb-2'} ${showAvatar ? 'w-20 sm:w-24 md:w-28' : 'px-3'}`}>
      {onClickCard && (
        <button
          type='button'
          aria-label={person.full_name}
          className='absolute inset-0 z-20 rounded-lg'
          onClick={onClickCard}
        />
      )}
      {isRingVisible && <CornerBadge symbol='💍' />}

      {/* 1. Avatar */}
      {showAvatar && <PersonAvatar person={person} />}

      {/* 2. Gender Icon + Name */}
      <div className='relative z-30 flex w-full flex-col items-center justify-center gap-1 px-0.5 sm:px-1'>
        <PersonName
          person={person}
          showAvatar={showAvatar}
          onClickName={onClickName}
        />
        {isDeceased && <LifeYears person={person} stacked={!showAvatar} />}
        {isDivorced && (
          <span className='max-w-full text-center text-small leading-tight text-ink-muted'>
            {t('divorced')}
          </span>
        )}
      </div>
    </div>
  )

  if (onClickCard || onClickName) {
    return content
  }

  return (
    <button
      type='button'
      {...preloadProps(memberDetailModal)}
      onClick={() => setMemberModalId(person.id)}
      className='block w-fit rounded-lg'>
      {content}
    </button>
  )
}

export default memo(FamilyNodeCard)
