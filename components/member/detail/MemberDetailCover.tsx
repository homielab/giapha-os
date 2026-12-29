'use client'

import { m } from 'framer-motion'
import Image from 'next/image'

import DefaultAvatar from '@/components/member/DefaultAvatar'
import { itemVariants } from '@/components/member/detail/memberDetailShared'
import { FemaleIcon, MaleIcon } from '@/components/member/GenderIcons'
import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { Person } from '@/core/types'

export default function MemberDetailCover({ person }: { person: Person }) {
  const avatarUrl = useAvatarUrl()
  return (
    <div className='relative h-16 shrink-0 bg-ink/5 sm:h-36'>
      <m.div
        variants={itemVariants}
        className='absolute -bottom-12 left-6 z-10 sm:-bottom-16 sm:left-8'>
        <div
          className={`flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-raised text-sm font-medium sm:h-32 sm:w-32 sm:border-[6px] ${
            person.gender === 'male'
              ? 'bg-info text-canvas'
              : person.gender === 'female'
                ? 'bg-highlight text-canvas'
                : 'bg-ink/5 text-ink-muted'
          }`}>
          {avatarUrl(person.avatar_url) ? (
            <Image
              unoptimized
              src={avatarUrl(person.avatar_url)!}
              alt={person.full_name}
              width={128}
              height={128}
              className='h-full w-full object-cover'
            />
          ) : (
            <DefaultAvatar gender={person.gender} size={128} />
          )}
        </div>
        {/* Gender Indicator Icon */}
        <div
          className={`absolute right-1 bottom-1 flex size-6 items-center justify-center rounded-full ring-2 ring-raised sm:right-2 sm:bottom-2 sm:size-8 sm:ring-4 ${
            person.gender === 'male'
              ? 'bg-info-soft text-info'
              : person.gender === 'female'
                ? 'bg-highlight-soft text-highlight'
                : 'bg-ink/5 text-ink-muted'
          }`}>
          {person.gender === 'male' ? (
            <MaleIcon className='size-4 sm:size-5' />
          ) : person.gender === 'female' ? (
            <FemaleIcon className='size-4 sm:size-5' />
          ) : null}
        </div>
      </m.div>
    </div>
  )
}
