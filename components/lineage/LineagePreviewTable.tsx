'use client'

import { ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'
import { ComputedUpdate } from '@/utils/lineageCompute'

interface LineagePreviewTableProps {
  updates: ComputedUpdate[]
  changedCount: number
}

export default function LineagePreviewTable({
  updates,
  changedCount
}: LineagePreviewTableProps) {
  const { t } = useI18n()
  const [showAll, setShowAll] = useState(false)
  const displayedRows = showAll ? updates : updates.slice(0, 20)

  return (
    <div>
      <div className='mb-3 flex items-center justify-between'>
        <p className='text-sm font-medium text-ink-muted'>
          <span className='font-medium text-ink'>{changedCount}</span>{' '}
          {t('membersWillUpdate')} /&nbsp;
          <span className='font-medium text-ink'>{updates.length}</span>{' '}
          {t('total')}
        </p>
      </div>

      <div className='overflow-hidden rounded-lg border border-line'>
        <div className='overflow-x-auto'>
          <table className='w-full text-sm'>
            <thead>
              <tr className='border-b border-line bg-canvas'>
                <th className='px-4 py-3 text-left font-medium whitespace-nowrap text-ink-muted'>
                  {t('name')}
                </th>
                <th className='px-4 py-3 text-center font-medium whitespace-nowrap text-ink-muted'>
                  {t('generationColumn')}
                </th>
                <th className='px-4 py-3 text-center font-medium whitespace-nowrap text-ink-muted'>
                  {t('orderColumn')}
                </th>
                <th className='px-4 py-3 text-center font-medium whitespace-nowrap text-ink-muted'>
                  {t('inLawColumn')}
                </th>
                <th className='px-4 py-3 text-center font-medium text-ink-muted'>
                  {t('status')}
                </th>
              </tr>
            </thead>
            <tbody>
              {displayedRows.map((u, i) => (
                <tr
                  key={u.id}
                  className={`border-b border-line transition-colors last:border-0 ${
                    u.changed ? 'bg-primary-soft/40' : ''
                  } ${i % 2 === 0 && !u.changed ? 'bg-raised' : !u.changed ? 'bg-canvas/30' : ''}`}>
                  <td className='px-4 py-3 font-medium text-ink'>
                    {u.full_name}
                  </td>
                  <td className='px-4 py-3 text-center'>
                    <span className='text-ink-muted'>
                      {u.old_generation ?? '—'}
                    </span>
                    {u.old_generation !== u.new_generation && (
                      <>
                        <span className='mx-2 text-line-strong'>→</span>
                        <span className='font-medium text-primary'>
                          {u.new_generation ?? '—'}
                        </span>
                      </>
                    )}
                  </td>
                  <td className='px-4 py-3 text-center'>
                    <span className='text-ink-muted'>
                      {u.old_birth_order ?? '—'}
                    </span>
                    {u.old_birth_order !== u.new_birth_order && (
                      <>
                        <span className='mx-2 text-line-strong'>→</span>
                        <span className='font-medium text-primary'>
                          {u.new_birth_order ?? '—'}
                        </span>
                      </>
                    )}
                  </td>
                  <td className='px-4 py-3 text-center'>
                    <span
                      className={
                        u.old_is_in_law !== u.new_is_in_law
                          ? 'text-ink-muted'
                          : ''
                      }>
                      {u.old_is_in_law
                        ? u.gender === 'male'
                          ? t('inLawMale')
                          : t('inLawFemale')
                        : '—'}
                    </span>
                    {u.old_is_in_law !== u.new_is_in_law && (
                      <>
                        <span className='mx-2 text-line-strong'>→</span>
                        <span className='font-medium text-primary'>
                          {u.new_is_in_law
                            ? u.gender === 'male'
                              ? t('inLawMale')
                              : t('inLawFemale')
                            : t('bloodline')}
                        </span>
                      </>
                    )}
                  </td>
                  <td className='px-4 py-3 text-center'>
                    {u.changed ? (
                      <span className='inline-block rounded-full border border-primary/30 bg-primary-soft px-2 py-0.5 text-sm font-medium text-primary'>
                        {t('updated')}
                      </span>
                    ) : (
                      <span className='inline-block rounded-full border border-line bg-sunken px-2 py-0.5 text-sm font-medium text-ink-muted'>
                        {t('unchanged')}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {updates.length > 20 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className='mx-auto mt-3 flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-primary'>
          {showAll ? (
            <>
              <ChevronUp className='size-4' /> {t('collapse')}
            </>
          ) : (
            <>
              <ChevronDown className='size-4' />{' '}
              {t('showAllMembers', { count: updates.length })}
            </>
          )}
        </button>
      )}
    </div>
  )
}
