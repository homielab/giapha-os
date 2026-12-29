'use client'

import { Card } from '@homielab/vui-react/card'
import { UsersIcon } from '@homielab/vui-react/icons'
import { m } from 'framer-motion'
import { useCallback, useState } from 'react'

import MemberDetailCover from '@/components/member/detail/MemberDetailCover'
import {
  containerVariants,
  itemVariants,
  RelationshipStats
} from '@/components/member/detail/memberDetailShared'
import MemberInfoCards from '@/components/member/detail/MemberInfoCards'
import MemberNameHeader from '@/components/member/detail/MemberNameHeader'
import MemberNotesSection from '@/components/member/detail/MemberNotesSection'
import MemberPrivateInfo from '@/components/member/detail/MemberPrivateInfo'
import MemberAvatarUrl from '@/components/member/MemberAvatarUrl'
import RelationshipManager from '@/components/relationship/RelationshipManager'
import { withPrivateDetails } from '@/core/members/privateDetails'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberDetailContentProps {
  person: Person
  privateData: Record<string, unknown> | null
  isAdmin: boolean
  canEdit?: boolean
  /** The name's heading level, see `MemberNameHeader`. */
  nameHeading?: 'h1' | 'h2'
}

export default function MemberDetailContent({
  person,
  privateData,
  isAdmin,
  canEdit = false,
  nameHeading
}: MemberDetailContentProps) {
  const { t } = useI18n()
  const [relStats, setRelStats] = useState<RelationshipStats | null>(null)

  const handleStatsLoaded = useCallback((stats: RelationshipStats) => {
    setRelStats(stats)
  }, [])

  const fullPerson = withPrivateDetails(person, privateData)
  const note = fullPerson.note || ''

  const isDeceased =
    person.is_deceased ||
    !!person.death_year ||
    !!person.death_month ||
    !!person.death_day ||
    !!person.death_lunar_year ||
    !!person.death_lunar_month ||
    !!person.death_lunar_day

  return (
    <m.div
      variants={containerVariants}
      initial='hidden'
      animate='show'
      className='bg-canvas'>
      {/* Header / Cover */}
      <MemberAvatarUrl avatar={person.avatar_url}>
        <MemberDetailCover person={person} />
      </MemberAvatarUrl>

      <div className='relative z-10 px-6 pt-16 pb-8 sm:px-8 sm:pt-20'>
        <MemberNameHeader
          person={person}
          fullName={fullPerson.full_name}
          isDeceased={isDeceased}
          heading={nameHeading}
        />

        <MemberInfoCards
          person={person}
          isDeceased={isDeceased}
          relStats={relStats}
        />

        <div className='mt-8 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-3'>
          {/* Main Info */}
          <div className='space-y-8 lg:col-span-2'>
            <MemberNotesSection note={note} />

            <m.section variants={itemVariants}>
              <h2 className='mb-4 flex items-center gap-2 text-base font-semibold text-ink sm:text-lg'>
                <UsersIcon
                  className='size-5 text-ink-muted'
                  aria-hidden='true'
                />
                {t('family')}
              </h2>
              <Card role='none' className='*:block *:p-4 sm:*:p-6'>
                <RelationshipManager
                  person={person}
                  isAdmin={isAdmin}
                  canEdit={canEdit}
                  onStatsLoaded={handleStatsLoaded}
                />
              </Card>
            </m.section>
          </div>

          {/* Sidebar / Private Info */}
          <div className='space-y-6'>
            <MemberPrivateInfo isAdmin={isAdmin} fullPerson={fullPerson} />
          </div>
        </div>
      </div>
    </m.div>
  )
}
