'use client'

import { useI18n } from '@/lib/i18n/useI18n'

interface RelationshipAddButtonsProps {
  onAddRelation: () => void
  onAddBulk: () => void
  onAddSpouse: () => void
}

export default function RelationshipAddButtons({
  onAddRelation,
  onAddBulk,
  onAddSpouse
}: RelationshipAddButtonsProps) {
  const { t } = useI18n()
  return (
    <div className='mt-4 flex flex-col gap-3 sm:flex-row print:hidden'>
      <button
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
