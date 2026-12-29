'use client'

import { Badge } from '@homielab/vui-react/badge'
import { Button } from '@homielab/vui-react/button'
import {
  PlusIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  XIcon
} from '@homielab/vui-react/icons'
import { Input } from '@homielab/vui-react/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@homielab/vui-react/popover'
import { cx } from '@homielab/vui-react/vui'
import { useRef } from 'react'

import MemberListSelects, {
  useFilterName,
  type MemberListSelectsProps
} from '@/components/member/MemberListSelects'
import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'
import { isImeComposing } from '@/utils/pickerNavigation'

interface MemberListToolbarProps extends MemberListSelectsProps {
  searchTerm: string
  onSearchTermChange: (value: string) => void
  canEdit: boolean
}

/**
 * Search, filter, sort and add, in one row at every width. Where the two
 * selects have no room beside the search field they sit in a panel.
 */
export default function MemberListToolbar({
  searchTerm,
  onSearchTermChange,
  canEdit,
  ...selects
}: MemberListToolbarProps) {
  const { t } = useI18n()
  const { setShowCreateMember } = useMemberListView()
  const rowRef = useRef<HTMLDivElement>(null)
  const panelButtonRef = useRef<HTMLButtonElement>(null)
  const filterName = useFilterName(selects.filterOption, selects.generations)
  const panelLabel = filterName
    ? t('filterAndSortActive', { filter: filterName })
    : t('filterAndSort')

  return (
    <div ref={rowRef} className='mb-4 flex items-center gap-2 sm:mb-6 sm:gap-3'>
      <div className='group relative min-w-0 flex-1 xl:max-w-sm'>
        <SearchIcon
          className='pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted transition-colors group-focus-within:text-primary'
          aria-hidden='true'
        />
        <Input
          type='search'
          label={t('searchMembers')}
          placeholder={t('searchMembers')}
          fieldClassName='[&>label]:sr-only'
          className={cx(
            'w-full pl-10 text-ellipsis [&::-webkit-search-cancel-button]:appearance-none',
            searchTerm ? 'pr-10' : 'pr-3'
          )}
          value={searchTerm}
          onChange={(e) => onSearchTermChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !isImeComposing(e)) onSearchTermChange('')
          }}
        />
        {searchTerm && (
          <Button
            variant='quiet'
            size='sm'
            icon={<XIcon className='block size-4' />}
            onClick={() => onSearchTermChange('')}
            className='absolute top-1/2 right-1.5 -translate-y-1/2'
            aria-label={t('clearSearch')}
            title={t('clearSearch')}
          />
        )}
      </div>

      <div className='hidden gap-3 xl:flex'>
        <MemberListSelects {...selects} />
      </div>

      <Popover>
        {/* `data-icon`: square like an icon-only button, the badge is a child */}
        <PopoverTrigger
          ref={panelButtonRef}
          render={
            <Button
              variant='secondary'
              data-icon=''
              className='relative xl:hidden'
              aria-label={panelLabel}
              title={panelLabel}>
              <SlidersHorizontalIcon className='size-5' aria-hidden='true' />
              {filterName && (
                <Badge
                  count={1}
                  label={filterName}
                  className='absolute -top-2 -right-2'
                  aria-hidden='true'
                />
              )}
            </Button>
          }
        />
        {/* Hangs from the whole row, so it is as wide as the row on phones */}
        <PopoverContent
          anchor={rowRef}
          align='end'
          aria-label={t('filterAndSort')}
          className='flex w-(--anchor-width) max-w-none flex-col gap-3 sm:w-80 xl:hidden'>
          <MemberListSelects {...selects} />
          {filterName && (
            <Button
              variant='quiet'
              icon={<XIcon className='block size-4' />}
              onClick={() => {
                // This button goes away with the filter: keep the focus.
                panelButtonRef.current?.focus()
                selects.onFilterOptionChange('all')
              }}>
              {t('clearFilters')}
            </Button>
          )}
        </PopoverContent>
      </Popover>

      {canEdit && (
        <Button
          icon={<PlusIcon className='block size-5 sm:size-4' />}
          onClick={() => setShowCreateMember(true)}
          aria-label={t('addMember')}
          title={t('addMember')}
          className='shrink-0 max-sm:aspect-square max-sm:px-0 xl:ml-auto'>
          <span className='hidden sm:inline'>{t('addMember')}</span>
        </Button>
      )}
    </div>
  )
}
