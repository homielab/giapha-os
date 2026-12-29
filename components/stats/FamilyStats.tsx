'use client'

import { Card } from '@homielab/vui-react/card'
import { CrownIcon, MoonIcon, StarIcon } from '@homielab/vui-react/icons'
import { m } from 'framer-motion'

import LifespanCard from '@/components/stats/LifespanCard'
import StatComparisons from '@/components/stats/StatComparisons'
import StatKeyNumbers from '@/components/stats/StatKeyNumbers'
import { useI18n } from '@/lib/i18n/useI18n'
import type { FamilyStatsResult } from '@/utils/familyStats'

interface FamilyStatsProps {
  stats: FamilyStatsResult
}

function GenerationRow({
  gen,
  count,
  max,
  delay
}: {
  gen: number
  count: number
  max: number
  delay: number
}) {
  const { t } = useI18n()
  const pct = max > 0 ? (count / max) * 100 : 0
  return (
    <div className='flex items-center gap-3'>
      <span className='w-28 shrink-0 text-sm font-medium whitespace-nowrap text-ink-muted'>
        {t('generationLabel', { generation: gen })}
      </span>
      <div className='h-2 flex-1 overflow-hidden rounded-full bg-fill'>
        <m.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6, delay, ease: 'easeOut' }}
          style={{ width: `${pct}%` }}
          className='h-full origin-left rounded-full bg-chart-1'
        />
      </div>
      <span className='w-8 shrink-0 text-right text-sm font-medium text-ink'>
        {count}
      </span>
    </div>
  )
}

export default function FamilyStats({ stats }: FamilyStatsProps) {
  const { t } = useI18n()

  return (
    <div className='space-y-8'>
      <StatKeyNumbers stats={stats} />

      {stats.total === 0 ? (
        <p className='text-base text-ink-muted'>{t('statsEmpty')}</p>
      ) : (
        <StatComparisons stats={stats} />
      )}

      {/* Generation Breakdown */}
      {stats.generationBreakdown.length > 0 && (
        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}>
          <Card role='none' className='h-full *:block *:p-8'>
            <h2 className='mb-5 flex items-center gap-2 text-base font-semibold text-ink'>
              <CrownIcon className='size-4 text-ink-muted' aria-hidden='true' />
              {t('generationDistribution')}
            </h2>
            <div className='space-y-3'>
              {stats.generationBreakdown.map(({ gen, count }, i) => (
                <GenerationRow
                  key={gen}
                  gen={gen}
                  count={count}
                  max={stats.total}
                  delay={0.55 + i * 0.07}
                />
              ))}
            </div>
            <p className='mt-4 text-sm text-ink-muted italic'>
              {t('generationAssignedHint')}
            </p>
          </Card>
        </m.div>
      )}

      <LifespanCard lifespan={stats.lifespan} />

      {/* Grid for Zodiacs */}
      <div className='grid grid-cols-1 gap-8 md:grid-cols-2'>
        {/* Zodiac Breakdown */}
        {stats.zodiacBreakdown.length > 0 && (
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.8 }}>
            <Card role='none' className='h-full *:block *:p-8'>
              <h2 className='mb-5 flex items-center gap-2 text-base font-semibold text-ink'>
                <StarIcon
                  className='size-4 text-ink-muted'
                  aria-hidden='true'
                />
                {t('zodiacSigns')}
              </h2>
              <div className='space-y-3'>
                {stats.zodiacBreakdown.map(({ name, count }, i) => {
                  const pct = stats.total > 0 ? (count / stats.total) * 100 : 0
                  return (
                    <div key={name} className='flex items-center gap-3'>
                      <span className='w-24 shrink-0 text-sm font-medium text-ink-muted'>
                        {t(name)}
                      </span>
                      <div className='h-2 flex-1 overflow-hidden rounded-full bg-fill'>
                        <m.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          style={{ width: `${pct}%` }}
                          transition={{
                            duration: 0.6,
                            delay: 0.85 + i * 0.07,
                            ease: 'easeOut'
                          }}
                          className='h-full origin-left rounded-full bg-chart-6'
                        />
                      </div>
                      <span className='w-8 shrink-0 text-right text-sm font-medium text-ink'>
                        {count}
                      </span>
                    </div>
                  )
                })}
              </div>
              <p className='mt-4 text-sm text-ink-muted italic'>
                {t('zodiacSolarHint')}
              </p>
            </Card>
          </m.div>
        )}

        {/* Chinese Zodiac Breakdown */}
        {stats.chineseZodiacBreakdown.length > 0 && (
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.95 }}>
            <Card role='none' className='h-full *:block *:p-8'>
              <h2 className='mb-5 flex items-center gap-2 text-base font-semibold text-ink'>
                <MoonIcon
                  className='size-4 text-ink-muted'
                  aria-hidden='true'
                />
                {t('chineseZodiac')}
              </h2>
              <div className='space-y-3'>
                {stats.chineseZodiacBreakdown.map(({ name, count }, i) => {
                  const pct = stats.total > 0 ? (count / stats.total) * 100 : 0
                  return (
                    <div key={name} className='flex items-center gap-3'>
                      <span className='w-24 shrink-0 text-sm font-medium text-ink-muted'>
                        {t(name)}
                      </span>
                      <div className='h-2 flex-1 overflow-hidden rounded-full bg-fill'>
                        <m.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          style={{ width: `${pct}%` }}
                          transition={{
                            duration: 0.6,
                            delay: 1 + i * 0.07,
                            ease: 'easeOut'
                          }}
                          className='h-full origin-left rounded-full bg-chart-4'
                        />
                      </div>
                      <span className='w-8 shrink-0 text-right text-sm font-medium text-ink'>
                        {count}
                      </span>
                    </div>
                  )
                })}
              </div>
              <p className='mt-4 text-sm text-ink-muted italic'>
                {t('chineseZodiacLunarHint')}
              </p>
            </Card>
          </m.div>
        )}
      </div>
    </div>
  )
}
