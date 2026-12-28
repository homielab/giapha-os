'use client'

import { AnimatePresence, m } from 'framer-motion'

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
    <div className='rounded-lg border border-line bg-fill p-5 md:col-span-2'>
      <div className='flex flex-col gap-4'>
        <label className='vui-check text-sm font-medium'>
          <input
            type='checkbox'
            checked={isDeceased}
            onChange={(e) => onDeceasedChange(e.target.checked)}
            className='vui-checkbox'
          />
          {t('deceasedStatus')}
        </label>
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
              {/* Lunar Date */}
              <div className='vui-field'>
                <label
                  id='member-lunar-death-date-label'
                  htmlFor='member-lunar-death-day'
                  className='vui-label'>
                  {t('lunarDeathDate')}
                </label>
                <div
                  role='group'
                  aria-labelledby='member-lunar-death-date-label'
                  className='grid grid-cols-3 gap-3'>
                  <input
                    id='member-lunar-death-day'
                    type='number'
                    step='1'
                    aria-label={t('day')}
                    placeholder={t('day')}
                    min='1'
                    max='30'
                    value={deathLunarDay}
                    onChange={(e) => onLunarChange('day', e.target.value)}
                    className='vui-input w-full'
                  />
                  <input
                    type='number'
                    step='1'
                    aria-label={t('month')}
                    placeholder={t('month')}
                    min='1'
                    max='12'
                    value={deathLunarMonth}
                    onChange={(e) => onLunarChange('month', e.target.value)}
                    className='vui-input w-full'
                  />
                  <input
                    type='number'
                    step='1'
                    aria-label={t('year')}
                    min='1000'
                    max='9999'
                    placeholder={t('year')}
                    value={deathLunarYear}
                    onChange={(e) => onLunarChange('year', e.target.value)}
                    className='vui-input w-full'
                  />
                </div>
                {hasLeapMonth(deathLunarMonth, deathLunarYear) && (
                  <label className='vui-check mt-1 text-sm'>
                    <input
                      type='checkbox'
                      checked={deathLunarLeap}
                      onChange={(e) => onLunarLeapChange(e.target.checked)}
                      className='vui-checkbox'
                    />
                    {t('lunarLeapMonth')}
                  </label>
                )}
              </div>

              {/* Solar Date */}
              <div className='vui-field'>
                <label
                  id='member-death-date-label'
                  htmlFor='member-death-day'
                  className='vui-label'>
                  {t('solarDeathDate')}
                </label>
                <div
                  role='group'
                  aria-labelledby='member-death-date-label'
                  className='grid grid-cols-3 gap-3'>
                  <input
                    id='member-death-day'
                    type='number'
                    step='1'
                    aria-label={t('day')}
                    placeholder={t('day')}
                    min='1'
                    max='31'
                    value={deathDay}
                    onChange={(e) => onSolarChange('day', e.target.value)}
                    className='vui-input w-full'
                  />
                  <input
                    type='number'
                    step='1'
                    aria-label={t('month')}
                    placeholder={t('month')}
                    min='1'
                    max='12'
                    value={deathMonth}
                    onChange={(e) => onSolarChange('month', e.target.value)}
                    className='vui-input w-full'
                  />
                  <input
                    type='number'
                    step='1'
                    aria-label={t('year')}
                    min='1000'
                    max='9999'
                    placeholder={t('year')}
                    value={deathYear}
                    onChange={(e) => onSolarChange('year', e.target.value)}
                    className='vui-input w-full'
                  />
                </div>
              </div>

              {/* Burial place */}
              <div className='vui-field'>
                <label htmlFor='member-burial-place' className='vui-label'>
                  {t('burialPlace')}
                </label>
                <input
                  id='member-burial-place'
                  type='text'
                  placeholder={t('burialPlacePlaceholder')}
                  maxLength={MAX_NOTE}
                  value={burialPlace}
                  onChange={(e) => onBurialPlaceChange(e.target.value)}
                  className='vui-input w-full'
                />
              </div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function DeceasedPhoneWarning() {
  const { t } = useI18n()
  return (
    <p id='member-phone-hint' className='vui-hint'>
      {t('deceasedPhone')}
    </p>
  )
}
