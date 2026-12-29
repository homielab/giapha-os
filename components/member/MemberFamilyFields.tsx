'use client'

import { Checkbox } from '@homielab/vui-react/checkbox'
import { Input } from '@homielab/vui-react/input'
import { AnimatePresence, m } from 'framer-motion'

import { useI18n } from '@/lib/i18n/useI18n'

interface MemberFamilyFieldsProps {
  isInLaw: boolean
  onIsInLawChange: (value: boolean) => void
  birthOrder: number | ''
  onBirthOrderChange: (value: number | '') => void
  generation: number | ''
  onGenerationChange: (value: number | '') => void
  hasGenerationChanged: boolean
  updateDescendantGenerations: boolean
  onUpdateDescendantGenerationsChange: (value: boolean) => void
}

const toNumber = (value: string) => (value ? Number(value) : '')

/**
 * Label, input and error on the rows of the grid around the fields: the two inputs stay
 * on one line when one label wraps or one field shows an error.
 */
const COUNT_FIELD =
  'row-span-3 grid grid-cols-1 grid-rows-subgrid gap-y-1 [&>label]:self-end'

/** Where the member stands in the family: birth order, generation, in-law. */
export default function MemberFamilyFields({
  isInLaw,
  onIsInLawChange,
  birthOrder,
  onBirthOrderChange,
  generation,
  onGenerationChange,
  hasGenerationChanged,
  updateDescendantGenerations,
  onUpdateDescendantGenerationsChange
}: MemberFamilyFieldsProps) {
  const { t } = useI18n()
  return (
    <div className='flex flex-col gap-4'>
      {/* Side by side on phones too. */}
      <div className='grid grid-cols-2 gap-x-3 gap-y-1 sm:gap-x-6'>
        <Input
          id='member-birth-order'
          label={t('birthOrder')}
          type='number'
          step='1'
          min='1'
          placeholder={t('birthOrderPlaceholder')}
          value={birthOrder}
          onChange={(e) => onBirthOrderChange(toNumber(e.target.value))}
          aria-describedby='member-counts-hint'
          fieldClassName={COUNT_FIELD}
        />
        <Input
          id='member-generation'
          label={t('generation')}
          type='number'
          step='1'
          min='1'
          placeholder={t('generationPlaceholder')}
          value={generation}
          onChange={(e) => onGenerationChange(toNumber(e.target.value))}
          aria-describedby='member-counts-hint'
          fieldClassName={COUNT_FIELD}
        />
      </div>
      <p id='member-counts-hint' className='vui-hint -mt-3'>
        {t('leaveBlank')}
      </p>

      <AnimatePresence>
        {hasGenerationChanged && (
          <m.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className='overflow-hidden'>
            <Checkbox
              id='member-update-descendants'
              label={
                <span className='text-sm font-medium'>
                  {t('updateDescendant')}
                </span>
              }
              hint={t('updateDescendantDescription')}
              checked={updateDescendantGenerations}
              onChange={(e) =>
                onUpdateDescendantGenerationsChange(e.target.checked)
              }
              fieldClassName='gap-1 rounded-md bg-accent-soft p-3'
            />
          </m.div>
        )}
      </AnimatePresence>

      <Checkbox
        label={t('inLaw')}
        checked={isInLaw}
        onChange={(e) => onIsInLawChange(e.target.checked)}
        fieldClassName='text-sm'
      />
    </div>
  )
}
