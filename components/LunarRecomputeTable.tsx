'use client'

import { useI18n } from '@/lib/i18n/useI18n'
import type { DateParts, LunarRecomputeRow } from '@/utils/lunarRecompute'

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
    <div className='overflow-hidden rounded-lg border border-line'>
      <div className='max-h-96 overflow-auto'>
        <table className='w-full text-sm'>
          <thead className='sticky top-0 bg-canvas'>
            <tr className='border-b border-line'>
              <th className='w-10 px-4 py-3 text-left'>
                <input
                  type='checkbox'
                  checked={allSelected}
                  onChange={onToggleAll}
                  disabled={disabled}
                  aria-label={t('lunarRecomputeSelectAll')}
                  className='size-4 rounded-md border-line-strong text-primary transition focus:ring-focus'
                />
              </th>
              <th className='px-4 py-3 text-left font-medium whitespace-nowrap text-ink-muted'>
                {t('name')}
              </th>
              <th className='px-4 py-3 text-left font-medium whitespace-nowrap text-ink-muted'>
                {t('lunarRecomputeSolar')}
              </th>
              <th className='px-4 py-3 text-left font-medium whitespace-nowrap text-ink-muted'>
                {t('lunarRecomputeStored')}
              </th>
              <th className='px-4 py-3 text-left font-medium whitespace-nowrap text-ink-muted'>
                {t('lunarRecomputeNew')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className={`border-b border-line last:border-0 ${
                  selected.has(row.id) ? 'bg-primary-soft/40' : 'bg-raised'
                }`}>
                <td className='px-4 py-3'>
                  <input
                    type='checkbox'
                    checked={selected.has(row.id)}
                    onChange={() => onToggle(row.id)}
                    disabled={disabled}
                    aria-label={t('lunarRecomputeSelectRow', {
                      name: row.fullName
                    })}
                    className='size-4 rounded-md border-line-strong text-primary transition focus:ring-focus'
                  />
                </td>
                <td className='px-4 py-3 font-medium text-ink'>
                  {row.fullName}
                </td>
                <td className='px-4 py-3 whitespace-nowrap text-ink-muted'>
                  {formatDate(row.solar)}
                </td>
                <td className='px-4 py-3 whitespace-nowrap text-ink-muted'>
                  {formatDate(row.stored)}
                </td>
                <td className='px-4 py-3 font-medium whitespace-nowrap text-primary'>
                  {formatDate(row.recomputed)}
                  {row.recomputed.leap && ` (${t('lunarRecomputeLeap')})`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
