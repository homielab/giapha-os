'use client'

import { Card } from '@homielab/vui-react/card'
import type { CSSProperties } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'
import { percentOf, type FamilyStatsResult } from '@/utils/familyStats'

interface Part {
  label: string
  count: number
  /** Fill of the part: a chart or gender token, e.g. 'bg-chart-1'. */
  color: string
}

/** Every second part is striped, so two parts differ by more than their colour. */
const STRIPES: CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(135deg, transparent 0 3px, var(--vui-color-bg-raised) 3px 5px)'
}
const fillOf = (index: number) => (index % 2 === 1 ? STRIPES : undefined)

/** Parts of the whole family as one bar; the numbers are in the text under it. */
function Comparison({
  title,
  parts,
  total
}: {
  title: string
  parts: Part[]
  total: number
}) {
  const { t } = useI18n()
  return (
    <section>
      <h3 className='text-sm font-semibold text-ink'>{title}</h3>
      <div
        aria-hidden='true'
        className='mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full bg-fill'>
        {parts.map(
          ({ label, count, color }, i) =>
            count > 0 && (
              <div
                key={label}
                style={{ width: `${(count / total) * 100}%`, ...fillOf(i) }}
                className={`h-full ${color}`}
              />
            )
        )}
      </div>
      <ul className='mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-muted'>
        {parts.map(({ label, count, color }, i) => (
          <li key={label} className='flex items-center gap-2'>
            <span
              aria-hidden='true'
              style={fillOf(i)}
              className={`inline-block size-3 shrink-0 rounded-full ${color}`}
            />
            <span>
              {label}{' '}
              <span className='font-semibold text-ink tabular-nums'>
                {count}
              </span>{' '}
              <span className='tabular-nums'>
                ({t('statsPercent', { percent: percentOf(count, total) })})
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Men and women, married or not, in-laws, eldest children: each against the whole family. */
export default function StatComparisons({
  stats
}: {
  stats: FamilyStatsResult
}) {
  const { t } = useI18n()
  const gender: Part[] = [
    { label: t('male'), count: stats.male, color: 'bg-info' },
    { label: t('female'), count: stats.female, color: 'bg-highlight' }
  ]
  if (stats.other > 0) {
    gender.push({
      label: t('otherGender'),
      count: stats.other,
      color: 'bg-chart-8'
    })
  }

  const marriage: Part[] = [
    { label: t('married'), count: stats.married, color: 'bg-chart-2' },
    { label: t('unmarried'), count: stats.unmarried, color: 'bg-chart-5' }
  ]
  if (stats.divorced > 0) {
    marriage.push({
      label: t('divorced'),
      count: stats.divorced,
      color: 'bg-chart-8'
    })
  }

  return (
    <Card role='none' className='*:gap-6 *:p-5 sm:*:p-8'>
      <h2 className='sr-only'>{t('statsComparisons')}</h2>
      <Comparison title={t('genderRatio')} parts={gender} total={stats.total} />
      <Comparison
        title={t('statsMarriage')}
        total={stats.total}
        parts={marriage}
      />
      <Comparison
        title={t('statsInLaws')}
        total={stats.total}
        parts={[
          {
            label: t('daughterInLawChild'),
            count: stats.daughtersInLaw,
            color: 'bg-highlight'
          },
          {
            label: t('sonInLawChild'),
            count: stats.sonsInLaw,
            color: 'bg-info'
          }
        ]}
      />
      <Comparison
        title={t('statsFirstBorn')}
        total={stats.total}
        parts={[
          {
            label: t('firstChild'),
            count: stats.firstBorn,
            color: 'bg-chart-4'
          }
        ]}
      />
    </Card>
  )
}
