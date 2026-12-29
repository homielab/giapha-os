'use client'

import {
  Table,
  TableRow,
  TableSelectAll,
  TableSelectCell
} from '@homielab/vui-react/table'

import type { DateParts, LunarRecomputeRow } from '@/core/lunar/lunarRecompute'
import { useI18n } from '@/lib/i18n/useI18n'

interface LunarRecomputeTableProps {
  rows: LunarRecomputeRow[]
  selected: Set<string>
  disabled: boolean
  onSelect: (ids: string[]) => void
}

function formatDate({ day, month, year }: DateParts): string {
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`
}

export default function LunarRecomputeTable({
  rows,
  selected,
  disabled,
  onSelect
}: LunarRecomputeTableProps) {
  const { t } = useI18n()

  return (
    <Table
      label={t('lunarRecomputeTitle')}
      sticky='header'
      labels={{ selectAll: t('lunarRecomputeSelectAll') }}
      rowIds={rows.map((row) => row.id)}
      selected={[...selected]}
      onSelectedChange={(ids) => {
        if (!disabled) onSelect(ids)
      }}>
      <thead>
        <tr>
          <TableSelectAll />
          <th scope='col'>{t('name')}</th>
          <th scope='col'>{t('lunarRecomputeSolar')}</th>
          <th scope='col'>{t('lunarRecomputeStored')}</th>
          <th scope='col'>{t('lunarRecomputeNew')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <TableRow key={row.id} rowId={row.id}>
            <TableSelectCell
              label={t('lunarRecomputeSelectRow', { name: row.fullName })}
              disabled={disabled}
            />
            <th scope='row'>{row.fullName}</th>
            <td className='vui-table-muted'>{formatDate(row.solar)}</td>
            <td className='vui-table-muted'>{formatDate(row.stored)}</td>
            <td className='font-medium text-primary'>
              {formatDate(row.recomputed)}
              {row.recomputed.leap && ` (${t('lunarRecomputeLeap')})`}
            </td>
          </TableRow>
        ))}
      </tbody>
    </Table>
  )
}
