'use client'

import { Stat, Stats } from '@homielab/vui-react/stat'

import { useI18n } from '@/lib/i18n/useI18n'
import { percentOf, type FamilyStatsResult } from '@/utils/familyStats'

/** The four numbers a visitor looks for first. */
export default function StatKeyNumbers({
  stats
}: {
  stats: FamilyStatsResult
}) {
  const { t } = useI18n()
  const { average } = stats.lifespan
  const numbers = [
    { label: t('totalMembers'), value: String(stats.total) },
    {
      label: t('statsGenerations'),
      value: String(stats.generationBreakdown.length)
    },
    {
      label: t('statsLiving'),
      value: String(stats.total - stats.deceased),
      note: t('statsDeceasedNote', {
        count: stats.deceased,
        percent: percentOf(stats.deceased, stats.total)
      })
    },
    {
      label: t('lifespanAverage'),
      value: average != null ? t('lifespanAge', { age: average }) : '—'
    }
  ]

  return (
    <Stats className='grid grid-cols-2 sm:grid-cols-4'>
      {numbers.map(({ label, value, note }) => (
        <Stat
          key={label}
          label={label}
          value={value}
          description={note && <span className='tabular-nums'>{note}</span>}
        />
      ))}
    </Stats>
  )
}
