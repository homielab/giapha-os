'use client'

import { Ref } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

interface RelationshipAddButtonsProps {
  /** The button that takes the focus when nothing else is left to hold it */
  firstButtonRef?: Ref<HTMLButtonElement>
  onAddRelation: () => void
  onAddBulk: () => void
  onAddSpouse: () => void
}

export default function RelationshipAddButtons({
  firstButtonRef,
  onAddRelation,
  onAddBulk,
  onAddSpouse
}: RelationshipAddButtonsProps) {
  const { t } = useI18n()
  return (
    <div className='mt-4 flex flex-col gap-3 sm:flex-row print:hidden'>
      <button
        ref={firstButtonRef}
        onClick={onAddRelation}
        type='button'
        className='vui-btn flex-1'
        data-variant='secondary'>
        + {t('addRelationship')}
      </button>

      <button
        onClick={onAddBulk}
        type='button'
        className='vui-btn flex-1'
        data-variant='secondary'>
        + {t('addChildren')}
      </button>

      <button
        onClick={onAddSpouse}
        type='button'
        className='vui-btn flex-1'
        data-variant='secondary'>
        + {t('addSpouse')}
      </button>
    </div>
  )
}
