'use client'

import { Checkbox } from '@homielab/vui-react/checkbox'
import { Input } from '@homielab/vui-react/input'
import { AnimatePresence, m } from 'framer-motion'

import MemberDateField from '@/components/member/MemberDateField'
import { MAX_NOTE } from '@/core/members/limits'
import { useI18n } from '@/lib/i18n/useI18n'
import { hasLeapMonth } from '@/utils/memberFormHelpers'

interface MemberDeathFieldsProps {
  isDeceased: boolean
  onDeceasedChange: (checked: boolean) => void
  deathDay: number | ''
  deathMonth: number | ''
  deathYear: number | ''
  deathLunarDay: number | ''
  deathLunarMonth: number | ''
  deathLunarYear: number | ''
  deathLunarLeap: boolean
  onLunarLeapChange: (leap: boolean) => void
  onSolarChange: (field: 'day' | 'month' | 'year', value: string) => void
  onLunarChange: (field: 'day' | 'month' | 'year', value: string) => void
  burialPlace: string
  onBurialPlaceChange: (value: string) => void
}

export default function MemberDeathFields({
  isDeceased,
  onDeceasedChange,
  deathDay,
  deathMonth,
  deathYear,
  deathLunarDay,
  deathLunarMonth,
  deathLunarYear,
  deathLunarLeap,
  onLunarLeapChange,
  onSolarChange,
  onLunarChange,
  burialPlace,
  onBurialPlaceChange
}: MemberDeathFieldsProps) {
  const { t } = useI18n()
  return (
    <div className='rounded-lg border border-line p-5 md:col-span-2'>
      <div className='flex flex-col gap-4'>
        <Checkbox
          label={t('deceasedStatus')}
          checked={isDeceased}
          onChange={(e) => onDeceasedChange(e.target.checked)}
          fieldClassName='text-sm font-medium'
        />
      </div>

      <AnimatePresence>
        {isDeceased && (
          <m.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className='mt-5 overflow-hidden'>
            <p className='vui-hint mb-4'>{t('dateHint')}</p>

            <div className='flex flex-col gap-5'>
              <MemberDateField
                legend={t('lunarDeathDate')}
                dayId='member-lunar-death-day'
                maxDay={30}
                day={deathLunarDay}
                month={deathLunarMonth}
                year={deathLunarYear}
                onChange={onLunarChange}>
                {hasLeapMonth(deathLunarMonth, deathLunarYear) && (
                  <Checkbox
                    label={t('lunarLeapMonth')}
                    checked={deathLunarLeap}
                    onChange={(e) => onLunarLeapChange(e.target.checked)}
                    fieldClassName='text-sm'
                  />
                )}
              </MemberDateField>

              <MemberDateField
                legend={t('solarDeathDate')}
                dayId='member-death-day'
                maxDay={31}
                day={deathDay}
                month={deathMonth}
                year={deathYear}
                onChange={onSolarChange}
              />

              <Input
                id='member-burial-place'
                label={t('burialPlace')}
                type='text'
                placeholder={t('burialPlacePlaceholder')}
                maxLength={MAX_NOTE}
                value={burialPlace}
                onChange={(e) => onBurialPlaceChange(e.target.value)}
              />
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
