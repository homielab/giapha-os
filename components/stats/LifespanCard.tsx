'use client'

import { Card } from '@homielab/vui-react/card'
import { HourglassIcon } from '@homielab/vui-react/icons'
import Image from 'next/image'
import Link from 'next/link'

import DefaultAvatar from '@/components/member/DefaultAvatar'
import { MemberAvatarUrls } from '@/components/member/MemberAvatarUrl'
import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { useI18n } from '@/lib/i18n/useI18n'
import type { FamilyStatsResult, LifespanPerson } from '@/utils/familyStats'
import { memberHref } from '@/utils/memberLinks'

const PHOTO_PX = 40

function LifespanPersonRow({
  label,
  person
}: {
  label: string
  person: LifespanPerson | null
}) {
  const { t } = useI18n()
  const avatarUrl = useAvatarUrl()
  const photo = person ? avatarUrl(person.avatar_url) : null
  return (
    <div>
      <dt className='text-sm text-ink-muted'>{label}</dt>
      <dd className='mt-1 text-base font-semibold text-ink'>
        {person ? (
          <Link
            href={memberHref(person.id)}
            className='group flex items-center gap-3'>
            <span className='flex size-10 shrink-0 overflow-hidden rounded-full bg-fill'>
              {photo ? (
                <Image
                  unoptimized
                  src={photo}
                  alt=''
                  width={PHOTO_PX}
                  height={PHOTO_PX}
                  className='h-full w-full object-cover'
                />
              ) : (
                <DefaultAvatar gender={person.gender} size={PHOTO_PX} />
              )}
            </span>
            <span>
              <span className='block text-primary underline-offset-2 group-hover:underline'>
                {person.name}
              </span>
              <span className='block text-sm font-normal text-ink-muted'>
                {t('lifespanAge', { age: person.age })}
              </span>
            </span>
          </Link>
        ) : (
          '—'
        )}
      </dd>
    </div>
  )
}

/** Average lifespan, the two oldest members with their photos, and the average by decade. */
export default function LifespanCard({
  lifespan
}: Pick<FamilyStatsResult, 'lifespan'>) {
  const { t } = useI18n()
  if (lifespan.counted === 0 && !lifespan.oldestLiving) return null
  const maxAvg = Math.max(0, ...lifespan.byDecade.map((d) => d.average))
  const people = [lifespan.longestLived, lifespan.oldestLiving].filter(
    (person) => person !== null
  )
  return (
    <Card role='none' className='*:block *:p-5 sm:*:p-8'>
      <h2 className='mb-5 flex items-center gap-2 text-base font-semibold text-ink'>
        <HourglassIcon className='size-4 text-ink-muted' aria-hidden='true' />
        {t('lifespanTitle')}
      </h2>
      <MemberAvatarUrls members={people}>
        <dl className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
          <div>
            <dt className='text-sm text-ink-muted'>{t('lifespanAverage')}</dt>
            <dd className='mt-1 text-base font-semibold text-ink'>
              {lifespan.average != null
                ? t('lifespanAge', { age: lifespan.average })
                : '—'}
            </dd>
          </div>
          <LifespanPersonRow
            label={t('lifespanLongestLived')}
            person={lifespan.longestLived}
          />
          <LifespanPersonRow
            label={t('lifespanOldestLiving')}
            person={lifespan.oldestLiving}
          />
        </dl>
      </MemberAvatarUrls>
      {lifespan.byDecade.length > 0 && (
        <>
          <h3 className='mt-6 mb-3 text-sm font-semibold text-ink-muted'>
            {t('lifespanByDecade')}
          </h3>
          <div className='space-y-3'>
            {lifespan.byDecade.map(({ decade, average, count }) => (
              <div key={decade} className='flex items-center gap-3'>
                <span className='w-20 shrink-0 text-sm font-medium whitespace-nowrap text-ink-muted'>
                  {t('lifespanDecade', { decade })}
                </span>
                <div className='h-2 flex-1 overflow-hidden rounded-full bg-fill'>
                  <div
                    style={{
                      width: `${maxAvg > 0 ? (average / maxAvg) * 100 : 0}%`
                    }}
                    className='h-full rounded-full bg-chart-3'
                  />
                </div>
                <span className='w-28 shrink-0 text-right text-sm text-ink'>
                  {t('lifespanAge', { age: average })}{' '}
                  <span className='text-ink-muted'>({count})</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      <p className='mt-4 text-sm text-ink-muted italic'>
        {t('lifespanCountedHint', { count: lifespan.counted })}
      </p>
    </Card>
  )
}
