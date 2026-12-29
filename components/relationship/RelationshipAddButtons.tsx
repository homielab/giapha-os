'use client'

import { Button } from '@homielab/vui-react/button'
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
      <Button
        variant='secondary'
        ref={firstButtonRef}
        onClick={onAddRelation}
        className='flex-1'>
        + {t('addRelationship')}
      </Button>

      <Button variant='secondary' onClick={onAddBulk} className='flex-1'>
        + {t('addChildren')}
      </Button>

      <Button variant='secondary' onClick={onAddSpouse} className='flex-1'>
        + {t('addSpouse')}
      </Button>
    </div>
  )
}
