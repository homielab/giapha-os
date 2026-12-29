'use client'

import { Table } from '@homielab/vui-react/table'

import type { DateParts, LunarRecomputeRow } from '@/core/lunar/lunarRecompute'
import { useI18n } from '@/lib/i18n/useI18n'

interface LunarRecomputeTableProps {
  rows: LunarRecomputeRow[]
  selected: Set<string>
  disabled: boolean
  onToggle: (id: string) => void
  onToggleAll: () => void
}

function formatDate({ day, month, year }: DateParts): string {
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`
}

export default function LunarRecomputeTable({
  rows,
  selected,
  disabled,
  onToggle,
  onToggleAll
}: LunarRecomputeTableProps) {
  const { t } = useI18n()
  const allSelected = rows.length > 0 && selected.size === rows.length

  return (
    <Table label={t('lunarRecomputeTitle')} sticky='header'>
      <thead>
        <tr>
          <th scope='col' className='vui-table-select'>
            <input
              type='checkbox'
              checked={allSelected}
              onChange={onToggleAll}
              disabled={disabled}
              aria-label={t('lunarRecomputeSelectAll')}
              className='vui-checkbox'
            />
          </th>
          <th scope='col'>{t('name')}</th>
          <th scope='col'>{t('lunarRecomputeSolar')}</th>
          <th scope='col'>{t('lunarRecomputeStored')}</th>
          <th scope='col'>{t('lunarRecomputeNew')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} data-selected={selected.has(row.id) || undefined}>
            <td className='vui-table-select'>
              <input
                type='checkbox'
                checked={selected.has(row.id)}
                onChange={() => onToggle(row.id)}
                disabled={disabled}
                aria-label={t('lunarRecomputeSelectRow', {
                  name: row.fullName
                })}
                className='vui-checkbox'
              />
            </td>
            <th scope='row'>{row.fullName}</th>
            <td className='vui-table-muted'>{formatDate(row.solar)}</td>
            <td className='vui-table-muted'>{formatDate(row.stored)}</td>
            <td className='font-medium text-primary'>
              {formatDate(row.recomputed)}
              {row.recomputed.leap && ` (${t('lunarRecomputeLeap')})`}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}
