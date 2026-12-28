'use client'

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
      {/* Side by side on phones too; `items-end` keeps the two inputs on one
          line when one label wraps. */}
      <div className='grid grid-cols-2 items-end gap-3 sm:gap-6'>
        <div className='vui-field'>
          <label htmlFor='member-birth-order' className='vui-label'>
            {t('birthOrder')}
          </label>
          <input
            id='member-birth-order'
            type='number'
            step='1'
            min='1'
            placeholder={t('birthOrderPlaceholder')}
            value={birthOrder}
            onChange={(e) => onBirthOrderChange(toNumber(e.target.value))}
            aria-describedby='member-counts-hint'
            className='vui-input w-full'
          />
        </div>

        <div className='vui-field'>
          <label htmlFor='member-generation' className='vui-label'>
            {t('generation')}
          </label>
          <input
            id='member-generation'
            type='number'
            step='1'
            min='1'
            placeholder={t('generationPlaceholder')}
            value={generation}
            onChange={(e) => onGenerationChange(toNumber(e.target.value))}
            aria-describedby='member-counts-hint'
            className='vui-input w-full'
          />
        </div>
      </div>
      <p id='member-counts-hint' className='vui-hint -mt-2'>
        {t('leaveBlank')}
      </p>

      <AnimatePresence>
        {hasGenerationChanged && (
          <m.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className='overflow-hidden'>
            <div className='vui-check-item rounded-md bg-accent-soft p-3'>
              <label className='vui-check text-sm font-medium'>
                <input
                  type='checkbox'
                  checked={updateDescendantGenerations}
                  onChange={(e) =>
                    onUpdateDescendantGenerationsChange(e.target.checked)
                  }
                  aria-describedby='member-update-descendants-hint'
                  className='vui-checkbox'
                />
                {t('updateDescendant')}
              </label>
              <p
                id='member-update-descendants-hint'
                className='vui-check-hint mt-1'>
                {t('updateDescendantDescription')}
              </p>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <label className='vui-check text-sm'>
        <input
          type='checkbox'
          checked={isInLaw}
          onChange={(e) => onIsInLawChange(e.target.checked)}
          className='vui-checkbox'
        />
        {t('inLaw')}
      </label>
    </div>
  )
}
