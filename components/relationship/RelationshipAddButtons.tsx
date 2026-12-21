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
        className='flex-1 rounded-lg border-2 border-dashed border-line bg-canvas/50 py-3 text-sm font-medium text-ink-muted transition-colors duration-200 hover:border-primary hover:bg-canvas hover:text-primary sm:rounded-lg'>
        + {t('addRelationship')}
      </button>

      <button
        onClick={onAddBulk}
        className='flex-1 rounded-lg border-2 border-dashed border-line bg-canvas/50 py-3 text-sm font-medium text-ink-muted transition-colors duration-200 hover:border-info hover:bg-canvas hover:text-info sm:rounded-lg'>
        + {t('addChildren')}
      </button>

      <button
        onClick={onAddSpouse}
        className='flex-1 rounded-lg border-2 border-dashed border-line bg-canvas/50 py-3 text-sm font-medium text-ink-muted transition-colors duration-200 hover:border-danger hover:bg-canvas hover:text-danger sm:rounded-lg'>
        + {t('addSpouse')}
      </button>
    </div>
  )
}
