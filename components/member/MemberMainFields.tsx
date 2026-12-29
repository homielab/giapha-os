'use client'

import { Input } from '@homielab/vui-react/input'
import { Select } from '@homielab/vui-react/select'

import MemberDateField from '@/components/member/MemberDateField'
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
  const onBirthChange = {
    day: onBirthDayChange,
    month: onBirthMonthChange,
    year: onBirthYearChange
  }
  return (
    <>
      <Input
        id='member-full-name'
        label={t('fullName')}
        type='text'
        required
        maxLength={MAX_NAME}
        value={fullName}
        onChange={(e) => onFullNameChange(e.target.value)}
        placeholder={t('fullNamePlaceholder')}
      />

      <Select
        id='member-gender'
        label={t('gender')}
        required
        value={gender}
        onChange={(e) => onGenderChange(e.target.value as Gender)}
        className='w-full'>
        <option value='male'>{t('male')}</option>
        <option value='female'>{t('female')}</option>
        <option value='other'>{t('otherGender')}</option>
      </Select>

      <div className='md:col-span-2'>
        <MemberDateField
          legend={t('solarBirthDate')}
          dayId='member-birth-day'
          maxDay={31}
          day={birthDay}
          month={birthMonth}
          year={birthYear}
          onChange={(part, value) => onBirthChange[part](toNumber(value))}
        />
      </div>
    </>
  )
}
