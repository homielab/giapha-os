'use client'

import { ChevronDownIcon, ChevronUpIcon } from '@homielab/vui-react/icons'
import { Seal } from '@homielab/vui-react/seal'
import { Table } from '@homielab/vui-react/table'
import { useState } from 'react'

import type { ComputedUpdate } from '@/core/tree/lineageUpdates'
import { useI18n } from '@/lib/i18n/useI18n'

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
          {t('membersWillUpdate', { count: changedCount })} /&nbsp;
          <span className='font-medium text-ink'>{updates.length}</span>{' '}
          {t('total')}
        </p>
      </div>

      <Table label={t('lineageOrder')}>
        <thead>
          <tr>
            <th scope='col'>{t('name')}</th>
            <th scope='col' className='text-center'>
              {t('generationColumn')}
            </th>
            <th scope='col' className='text-center'>
              {t('orderColumn')}
            </th>
            <th scope='col' className='text-center'>
              {t('inLawColumn')}
            </th>
            <th scope='col' className='text-center'>
              {t('status')}
            </th>
          </tr>
        </thead>
        <tbody>
          {displayedRows.map((u) => (
            <tr
              key={u.id}
              className={u.changed ? 'bg-primary-soft/40' : undefined}>
              <th scope='row'>{u.full_name}</th>
              <td className='text-center'>
                <span className='inline-flex items-center justify-center'>
                  {u.old_generation !== u.new_generation && (
                    <>
                      <span className='text-ink-muted'>
                        {u.old_generation ?? '—'}
                      </span>
                      <span
                        className='mx-2 text-line-strong'
                        aria-hidden='true'>
                        →
                      </span>
                    </>
                  )}
                  <GenerationSeal generation={u.new_generation} />
                </span>
              </td>
              <td className='text-center'>
                <span className='text-ink-muted'>
                  {u.old_birth_order ?? '—'}
                </span>
                {u.old_birth_order !== u.new_birth_order && (
                  <>
                    <span className='mx-2 text-line-strong' aria-hidden='true'>
                      →
                    </span>
                    <span className='font-medium text-primary'>
                      {u.new_birth_order ?? '—'}
                    </span>
                  </>
                )}
              </td>
              <td className='text-center'>
                <span
                  className={
                    u.old_is_in_law !== u.new_is_in_law ? 'text-ink-muted' : ''
                  }>
                  {u.old_is_in_law
                    ? u.gender === 'male'
                      ? t('inLawMale')
                      : t('inLawFemale')
                    : '—'}
                </span>
                {u.old_is_in_law !== u.new_is_in_law && (
                  <>
                    <span className='mx-2 text-line-strong' aria-hidden='true'>
                      →
                    </span>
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
              <td className='text-center'>
                {u.changed ? (
                  <span className='vui-tag' data-tone='primary'>
                    {t('updated')}
                  </span>
                ) : (
                  <span className='vui-tag'>{t('unchanged')}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      {updates.length > 20 && (
        <button
          type='button'
          onClick={() => setShowAll(!showAll)}
          className='vui-btn mx-auto mt-3 flex'
          data-variant='quiet'
          data-size='sm'>
          {showAll ? (
            <>
              <ChevronUpIcon className='size-4' aria-hidden='true' />{' '}
              {t('collapse')}
            </>
          ) : (
            <>
              <ChevronDownIcon className='size-4' aria-hidden='true' />{' '}
              {t('showAllMembers', { count: updates.length })}
            </>
          )}
        </button>
      )}
    </div>
  )
}

/** A generation number as a small seal; '—' when there is none. */
function GenerationSeal({ generation }: { generation: number | null }) {
  const { t } = useI18n()
  if (generation == null) return <span className='text-ink-muted'>—</span>
  return (
    <Seal size='sm' label={t('generationLabel', { generation })}>
      {generation}
    </Seal>
  )
}
