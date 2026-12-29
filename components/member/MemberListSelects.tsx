'use client'

import { ArrowUpDownIcon, FunnelIcon } from '@homielab/vui-react/icons'
import { Select } from '@homielab/vui-react/select'

import { generationFilterOption } from '@/core/members/memberFilters'
import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'

const FILTERS: [value: string, label: TranslationKey][] = [
  ['all', 'all'],
  ['male', 'male'],
  ['female', 'female'],
  ['in_law_female', 'daughterInLaw'],
  ['in_law_male', 'sonInLaw'],
  ['deceased', 'deceased'],
  ['first_child', 'firstChild'],
  ['alive', 'filterAlive'],
  ['missingBirthYear', 'filterMissingBirthYear']
]

const SORTS: [value: string, label: TranslationKey][] = [
  ['birth_asc', 'birthAsc'],
  ['birth_desc', 'birthDesc'],
  ['name_asc', 'nameAsc'],
  ['name_desc', 'nameDesc'],
  ['updated_desc', 'updatedDesc'],
  ['updated_asc', 'updatedAsc'],
  ['generation_asc', 'generationAsc'],
  ['generation_desc', 'generationDesc']
]

export interface MemberListSelectsProps {
  filterOption: string
  generations: number[]
  onFilterOptionChange: (value: string) => void
  sortOption: string
  onSortOptionChange: (value: string) => void
}

/** The name of the chosen filter as the select shows it; null when none is on. */
export function useFilterName(filterOption: string, generations: number[]) {
  const { t } = useI18n()
  if (filterOption === 'all') return null
  const generation = generations.find(
    (n) => generationFilterOption(n) === filterOption
  )
  if (generation !== undefined) return t('filterGeneration', { n: generation })
  const label = FILTERS.find(([value]) => value === filterOption)?.[1]
  return label ? t(label) : null
}

/** The filter and the order of the member list: in the toolbar, or in its panel. */
export default function MemberListSelects({
  filterOption,
  generations,
  onFilterOptionChange,
  sortOption,
  onSortOptionChange
}: MemberListSelectsProps) {
  const { t } = useI18n()
  return (
    <>
      <div className='relative'>
        <FunnelIcon
          className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-ink-muted'
          aria-hidden='true'
        />
        <Select
          label={t('filterLabel')}
          fieldClassName='[&>label]:sr-only'
          className='w-full pl-9 xl:w-52'
          value={filterOption}
          onChange={(e) => onFilterOptionChange(e.target.value)}>
          {FILTERS.map(([value, label]) => (
            <option key={value} value={value}>
              {t(label)}
            </option>
          ))}
          {generations.length > 0 && (
            <optgroup label={t('filterGenerationGroup')}>
              {generations.map((n) => (
                <option key={n} value={generationFilterOption(n)}>
                  {t('filterGeneration', { n })}
                </option>
              ))}
            </optgroup>
          )}
        </Select>
      </div>

      <div className='relative'>
        <ArrowUpDownIcon
          className='pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-ink-muted'
          aria-hidden='true'
        />
        <Select
          label={t('sortLabel')}
          fieldClassName='[&>label]:sr-only'
          className='w-full pl-9 xl:w-68'
          value={sortOption}
          onChange={(e) => onSortOptionChange(e.target.value)}>
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>
              {t(label)}
            </option>
          ))}
        </Select>
      </div>
    </>
  )
}
