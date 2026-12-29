'use client'

import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { Fieldset } from '@homielab/vui-react/fieldset'
import { XIcon } from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'
import { Select } from '@homielab/vui-react/select'
import { Tag } from '@homielab/vui-react/tag'

import {
  BulkChildRow,
  emptyBulkChildRow,
  EnrichedRelationship
} from '@/components/relationship/relationshipTypes'
import { MAX_NAME } from '@/core/members/limits'
import { useI18n } from '@/lib/i18n/useI18n'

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
    <div className='mt-4 rounded-lg border border-line bg-fill p-4 [--vui-focus-gap:var(--vui-color-bg-raised)] sm:p-5'>
      <h3 className='mb-3 text-base font-semibold text-ink'>
        {t('addBulkChildren')}
      </h3>

      <div className='space-y-4'>
        <Select
          id='bulk-spouse'
          label={t('otherParent')}
          name='bulk-spouse'
          value={selectedSpouseId}
          onChange={(e) => onSpouseChange(e.target.value)}>
          <option value='unknown'>{t('unknownOtherParent')}</option>
          {spouseOptions.map((rel) => (
            <option key={rel.id} value={rel.targetPerson.id}>
              {rel.targetPerson.full_name} {rel.note ? `(${rel.note})` : ''}
            </option>
          ))}
        </Select>

        <Fieldset legend={t('childrenList')} className='gap-3'>
          {bulkChildren.map((child, index) => (
            <Card
              key={child.id}
              role='none'
              className='[--vui-focus-gap:var(--vui-color-bg-raised)] *:block *:p-3 sm:*:p-4'>
              {/* Header: number + remove */}
              <div className='mb-2.5 flex items-center justify-between'>
                <Tag tone='info'>{t('nthChild', { count: index + 1 })}</Tag>
                <Button
                  variant='quiet'
                  size='sm'
                  icon={<XIcon className='block size-4' />}
                  onClick={() => removeRow(index)}
                  title={t('remove')}
                  aria-label={t('remove')}
                />
              </div>
              {/* Fields */}
              <div className='flex flex-wrap gap-2 sm:flex-nowrap'>
                <Input
                  id={`child-birth-order-${child.id}`}
                  name={`child-birth-order-${child.id}`}
                  type='number'
                  label={t('birthOrder')}
                  placeholder={t('birthOrderShort')}
                  min='1'
                  value={child.birthOrder}
                  onChange={(e) =>
                    updateRow(index, { birthOrder: e.target.value })
                  }
                  className='px-1 text-center'
                  fieldClassName='w-14 shrink-0 [&>label]:sr-only'
                />
                <Input
                  id={`child-name-${child.id}`}
                  name={`child-name-${child.id}`}
                  type='text'
                  label={t('childName')}
                  placeholder={t('requiredFullName')}
                  maxLength={MAX_NAME}
                  value={child.name}
                  onChange={(e) => updateRow(index, { name: e.target.value })}
                  fieldClassName='w-[calc(100%-4rem)] min-w-0 sm:w-auto sm:flex-1 [&>label]:sr-only'
                />
                <Select
                  id={`child-gender-${child.id}`}
                  name={`child-gender-${child.id}`}
                  label={t('gender')}
                  value={child.gender}
                  onChange={(e) =>
                    updateRow(index, {
                      gender: e.target.value as 'male' | 'female' | 'other'
                    })
                  }
                  fieldClassName='w-[calc(50%-0.25rem)] shrink-0 sm:w-28 [&>label]:sr-only'>
                  <option value='male'>{t('male')}</option>
                  <option value='female'>{t('female')}</option>
                  <option value='other'>{t('otherGender')}</option>
                </Select>
                <Input
                  id={`child-birth-year-${child.id}`}
                  name={`child-birth-year-${child.id}`}
                  type='number'
                  label={t('birthYear')}
                  placeholder={t('birthYear')}
                  value={child.birthYear}
                  onChange={(e) =>
                    updateRow(index, { birthYear: e.target.value })
                  }
                  fieldClassName='w-[calc(50%-0.25rem)] shrink-0 sm:w-24 [&>label]:sr-only'
                />
              </div>
            </Card>
          ))}

          <Button variant='secondary' onClick={addRow} className='w-full'>
            + {t('addRow')}
          </Button>
        </Fieldset>

        <div className='flex gap-2 border-t border-line pt-4'>
          <Button
            onClick={onSave}
            loading={processing}
            disabled={bulkChildren.every((c) => c.name.trim() === '')}
            className='flex-1'>
            {processing ? t('saving') : t('saveAll')}
          </Button>
          <Button variant='secondary' onClick={onCancel}>
            {t('cancel')}
          </Button>
        </div>
      </div>
    </div>
  )
}
