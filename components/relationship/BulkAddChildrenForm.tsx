'use client'

import { X } from 'lucide-react'

import {
  BulkChildRow,
  emptyBulkChildRow,
  EnrichedRelationship
} from '@/components/relationship/relationshipTypes'
import { useI18n } from '@/lib/i18n/useI18n'
import { MAX_NAME } from '@/utils/limits'

interface BulkAddChildrenFormProps {
  spouseOptions: EnrichedRelationship[]
  bulkChildren: BulkChildRow[]
  onBulkChildrenChange: (rows: BulkChildRow[]) => void
  selectedSpouseId: string
  onSpouseChange: (value: string) => void
  processing: boolean
  onSave: () => void
  onCancel: () => void
}

export default function BulkAddChildrenForm({
  spouseOptions,
  bulkChildren,
  onBulkChildrenChange,
  selectedSpouseId,
  onSpouseChange,
  processing,
  onSave,
  onCancel
}: BulkAddChildrenFormProps) {
  const { t } = useI18n()

  const updateRow = (index: number, patch: Partial<BulkChildRow>) => {
    const newBulk = bulkChildren.map((row, i) =>
      i === index ? { ...row, ...patch } : row
    )
    onBulkChildrenChange(newBulk)
  }

  const removeRow = (index: number) => {
    let newBulk = bulkChildren.filter((_, i) => i !== index)
    if (newBulk.length === 0) {
      newBulk = [emptyBulkChildRow()]
    }
    onBulkChildrenChange(newBulk)
  }

  const addRow = () => {
    onBulkChildrenChange([
      ...bulkChildren,
      emptyBulkChildRow(String(bulkChildren.length + 1))
    ])
  }

  return (
    <div className='mt-4 rounded-lg border border-line bg-sunken p-4 [--vui-focus-gap:var(--vui-color-bg-sunken)] sm:p-5'>
      <h4 className='mb-3 text-base font-semibold text-ink'>
        {t('addBulkChildren')}
      </h4>

      <div className='space-y-4'>
        <div className='vui-field'>
          <label htmlFor='bulk-spouse' className='vui-label'>
            {t('otherParent')}
          </label>
          <div className='vui-select-wrap'>
            <select
              id='bulk-spouse'
              name='bulk-spouse'
              value={selectedSpouseId}
              onChange={(e) => onSpouseChange(e.target.value)}
              className='vui-select w-full'>
              <option value='unknown'>{t('unknownOtherParent')}</option>
              {spouseOptions.map((rel) => (
                <option key={rel.id} value={rel.targetPerson.id}>
                  {rel.targetPerson.full_name} {rel.note ? `(${rel.note})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className='space-y-3'>
          <span className='vui-label block'>{t('childrenList')}</span>
          {bulkChildren.map((child, index) => (
            <div
              key={child.id}
              className='rounded-lg border border-line bg-raised p-3 [--vui-focus-gap:var(--vui-color-bg-raised)] sm:p-4'>
              {/* Header: number + remove */}
              <div className='mb-2.5 flex items-center justify-between'>
                <span className='vui-tag' data-tone='info'>
                  {t('nthChild', { count: index + 1 })}
                </span>
                <button
                  type='button'
                  onClick={() => removeRow(index)}
                  className='vui-btn'
                  data-variant='quiet'
                  data-size='sm'
                  data-icon
                  title={t('remove')}
                  aria-label={t('remove')}>
                  <X className='size-4' aria-hidden='true' />
                </button>
              </div>
              {/* Fields */}
              <div className='flex flex-wrap gap-2 sm:flex-nowrap'>
                <input
                  id={`child-birth-order-${child.id}`}
                  name={`child-birth-order-${child.id}`}
                  type='number'
                  aria-label={t('birthOrder')}
                  placeholder={t('birthOrderShort')}
                  min='1'
                  value={child.birthOrder}
                  onChange={(e) =>
                    updateRow(index, { birthOrder: e.target.value })
                  }
                  className='vui-input w-14 shrink-0 px-1 text-center'
                />
                <input
                  id={`child-name-${child.id}`}
                  name={`child-name-${child.id}`}
                  type='text'
                  aria-label={t('childName')}
                  placeholder={t('requiredFullName')}
                  maxLength={MAX_NAME}
                  value={child.name}
                  onChange={(e) => updateRow(index, { name: e.target.value })}
                  className='vui-input w-[calc(100%-4rem)] min-w-0 sm:w-auto sm:flex-1'
                />
                <div className='vui-select-wrap w-[calc(50%-0.25rem)] shrink-0 sm:w-28'>
                  <select
                    id={`child-gender-${child.id}`}
                    name={`child-gender-${child.id}`}
                    aria-label={t('gender')}
                    value={child.gender}
                    onChange={(e) =>
                      updateRow(index, {
                        gender: e.target.value as 'male' | 'female' | 'other'
                      })
                    }
                    className='vui-select w-full'>
                    <option value='male'>{t('male')}</option>
                    <option value='female'>{t('female')}</option>
                    <option value='other'>{t('otherGender')}</option>
                  </select>
                </div>
                <input
                  id={`child-birth-year-${child.id}`}
                  name={`child-birth-year-${child.id}`}
                  type='number'
                  aria-label={t('birthYear')}
                  placeholder={t('birthYear')}
                  value={child.birthYear}
                  onChange={(e) =>
                    updateRow(index, { birthYear: e.target.value })
                  }
                  className='vui-input w-[calc(50%-0.25rem)] shrink-0 sm:w-24'
                />
              </div>
            </div>
          ))}

          <button
            type='button'
            onClick={addRow}
            className='vui-btn w-full'
            data-variant='secondary'>
            + {t('addRow')}
          </button>
        </div>

        <div className='flex gap-2 border-t border-line pt-4'>
          <button
            type='button'
            onClick={onSave}
            disabled={
              processing || bulkChildren.every((c) => c.name.trim() === '')
            }
            className='vui-btn flex-1'
            data-variant='primary'>
            {processing ? t('saving') : t('saveAll')}
          </button>
          <button
            type='button'
            onClick={onCancel}
            className='vui-btn'
            data-variant='secondary'>
            {t('cancel')}
          </button>
        </div>
      </div>
    </div>
  )
}
