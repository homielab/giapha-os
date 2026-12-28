'use client'

import { MAX_NAME } from '@/core/members/limits'
import { Gender } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberMainFieldsProps {
  fullName: string
  onFullNameChange: (value: string) => void
  gender: Gender
  onGenderChange: (value: Gender) => void
  birthDay: number | ''
  onBirthDayChange: (value: number | '') => void
  birthMonth: number | ''
  onBirthMonthChange: (value: number | '') => void
  birthYear: number | ''
  onBirthYearChange: (value: number | '') => void
}

const toNumber = (value: string) => (value ? Number(value) : '')

/** What nearly every member has: name, gender and birth date. */
export default function MemberMainFields({
  fullName,
  onFullNameChange,
  gender,
  onGenderChange,
  birthDay,
  onBirthDayChange,
  birthMonth,
  onBirthMonthChange,
  birthYear,
  onBirthYearChange
}: MemberMainFieldsProps) {
  const { t } = useI18n()
  return (
    <>
      <div className='vui-field'>
        <label htmlFor='member-full-name' className='vui-label'>
          {t('fullName')} <span className='vui-required'>*</span>
        </label>
        <input
          id='member-full-name'
          type='text'
          required
          maxLength={MAX_NAME}
          value={fullName}
          onChange={(e) => onFullNameChange(e.target.value)}
          className='vui-input w-full'
          placeholder={t('fullNamePlaceholder')}
        />
      </div>

      <div className='vui-field'>
        <label htmlFor='member-gender' className='vui-label'>
          {t('gender')} <span className='vui-required'>*</span>
        </label>
        <div className='vui-select-wrap'>
          <select
            id='member-gender'
            value={gender}
            onChange={(e) => onGenderChange(e.target.value as Gender)}
            className='vui-select w-full'>
            <option value='male'>{t('male')}</option>
            <option value='female'>{t('female')}</option>
            <option value='other'>{t('otherGender')}</option>
          </select>
        </div>
      </div>

      <div className='vui-field md:col-span-2'>
        <label
          id='member-birth-date-label'
          htmlFor='member-birth-day'
          className='vui-label'>
          {t('solarBirthDate')}
        </label>
        <div
          role='group'
          aria-labelledby='member-birth-date-label'
          className='grid grid-cols-3 gap-3'>
          <input
            id='member-birth-day'
            type='number'
            step='1'
            aria-label={t('day')}
            placeholder={t('day')}
            min='1'
            max='31'
            value={birthDay}
            onChange={(e) => onBirthDayChange(toNumber(e.target.value))}
            className='vui-input w-full'
          />
          <input
            type='number'
            step='1'
            aria-label={t('month')}
            placeholder={t('month')}
            min='1'
            max='12'
            value={birthMonth}
            onChange={(e) => onBirthMonthChange(toNumber(e.target.value))}
            className='vui-input w-full'
          />
          <input
            type='number'
            step='1'
            aria-label={t('year')}
            min='1000'
            max='9999'
            placeholder={t('year')}
            value={birthYear}
            onChange={(e) => onBirthYearChange(toNumber(e.target.value))}
            className='vui-input w-full'
          />
        </div>
      </div>
    </>
  )
}
