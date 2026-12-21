'use client'

import { ArrowUpDown, Filter, Plus, Search, X } from 'lucide-react'

import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'
import { generationFilterOption } from '@/utils/memberFilters'
import { isImeComposing } from '@/utils/pickerNavigation'

interface MemberListToolbarProps {
  searchTerm: string
  onSearchTermChange: (value: string) => void
  filterOption: string
  generations: number[]
  onFilterOptionChange: (value: string) => void
  sortOption: string
  onSortOptionChange: (value: string) => void
  canEdit: boolean
}

export default function MemberListToolbar({
  searchTerm,
  onSearchTermChange,
  filterOption,
  generations,
  onFilterOptionChange,
  sortOption,
  onSortOptionChange,
  canEdit
}: MemberListToolbarProps) {
  const { t } = useI18n()
  const { setShowCreateMember } = useMemberListView()

  return (
    <div className='mb-8'>
      <div className='flex w-full flex-col items-start justify-between gap-4 rounded-lg border border-line bg-raised p-4 sm:flex-row sm:items-center sm:p-5'>
        <div className='flex w-full flex-1 flex-col gap-4 sm:w-auto sm:flex-row'>
          <div className='group relative max-w-sm flex-1'>
            <Search
              className='pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted transition-colors group-focus-within:text-primary'
              aria-hidden='true'
            />
            <input
              type='search'
              placeholder={t('searchMembers')}
              aria-label={t('searchMembers')}
              className='vui-input w-full pr-10 pl-10 [&::-webkit-search-cancel-button]:appearance-none'
              value={searchTerm}
              onChange={(e) => onSearchTermChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && !isImeComposing(e))
                  onSearchTermChange('')
              }}
            />
            {searchTerm && (
              <button
                type='button'
                onClick={() => onSearchTermChange('')}
                className='vui-btn absolute top-1/2 right-1.5 -translate-y-1/2'
                data-variant='quiet'
                data-size='sm'
                data-icon
                aria-label={t('clearSearch')}
                title={t('clearSearch')}>
                <X className='size-4' aria-hidden='true' />
              </button>
            )}
          </div>
          <div className='flex w-full flex-col items-center gap-2 sm:w-auto sm:flex-row sm:gap-3'>
            <div className='vui-select-wrap w-full sm:w-auto'>
              <Filter
                className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-ink-muted'
                aria-hidden='true'
              />
              <select
                aria-label={t('filterLabel')}
                className='vui-select w-full pl-9 sm:w-40'
                value={filterOption}
                onChange={(e) => onFilterOptionChange(e.target.value)}>
                <option value='all'>{t('all')}</option>
                <option value='male'>{t('male')}</option>
                <option value='female'>{t('female')}</option>
                <option value='in_law_female'>{t('daughterInLaw')}</option>
                <option value='in_law_male'>{t('sonInLaw')}</option>
                <option value='deceased'>{t('deceased')}</option>
                <option value='first_child'>{t('firstChild')}</option>
                <option value='alive'>{t('filterAlive')}</option>
                <option value='missingBirthYear'>
                  {t('filterMissingBirthYear')}
                </option>
                {generations.length > 0 && (
                  <optgroup label={t('filterGenerationGroup')}>
                    {generations.map((n) => (
                      <option key={n} value={generationFilterOption(n)}>
                        {t('filterGeneration', { n })}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div className='vui-select-wrap w-full sm:w-auto'>
              <ArrowUpDown
                className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-ink-muted'
                aria-hidden='true'
              />
              <select
                aria-label={t('sortLabel')}
                className='vui-select w-full pl-9 sm:w-52'
                value={sortOption}
                onChange={(e) => onSortOptionChange(e.target.value)}>
                <option value='birth_asc'>{t('birthAsc')}</option>
                <option value='birth_desc'>{t('birthDesc')}</option>
                <option value='name_asc'>{t('nameAsc')}</option>
                <option value='name_desc'>{t('nameDesc')}</option>
                <option value='updated_desc'>{t('updatedDesc')}</option>
                <option value='updated_asc'>{t('updatedAsc')}</option>
                <option value='generation_asc'>{t('generationAsc')}</option>
                <option value='generation_desc'>{t('generationDesc')}</option>
              </select>
            </div>
          </div>
        </div>
        {canEdit && (
          <button
            type='button'
            onClick={() => setShowCreateMember(true)}
            className='vui-btn'
            data-variant='primary'>
            <Plus className='size-4' strokeWidth={2.5} aria-hidden='true' />
            {t('addMember')}
          </button>
        )}
      </div>
    </div>
  )
}
