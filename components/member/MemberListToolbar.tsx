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
import { cx } from '@homielab/vui-react/vui'

import MemberListSelects, {
  useFilterName,
  type MemberListSelectsProps
} from '@/components/member/MemberListSelects'
import { useMemberListView } from '@/context/useMemberListView'
import { usePopupMenu } from '@/hooks/usePopupMenu'
import { useI18n } from '@/lib/i18n/useI18n'
import { isImeComposing } from '@/utils/pickerNavigation'

interface MemberListToolbarProps extends MemberListSelectsProps {
  searchTerm: string
  onSearchTermChange: (value: string) => void
  canEdit: boolean
  /** Starts with the filter and sort panel open. */
  defaultPanelOpen?: boolean
}

/**
 * Search, filter, sort and add, in one row at every width. Where the two
 * selects have no room beside the search field they sit in a panel.
 */
export default function MemberListToolbar({
  searchTerm,
  onSearchTermChange,
  canEdit,
  defaultPanelOpen = false,
  ...selects
}: MemberListToolbarProps) {
  const { t } = useI18n()
  const { setShowCreateMember } = useMemberListView()
  const { isOpen, toggle, containerRef, buttonRef, menuId, buttonProps } =
    usePopupMenu(defaultPanelOpen)
  const filterName = useFilterName(selects.filterOption, selects.generations)
  const panelLabel = filterName
    ? t('filterAndSortActive', { filter: filterName })
    : t('filterAndSort')

  return (
    // The panel hangs from the whole row, so it is as wide as the row on phones.
    <div className='relative z-20 mb-4 flex items-center gap-2 sm:mb-6 sm:gap-3'>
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

      <div className='xl:hidden' ref={containerRef}>
        {/* `data-icon`: square like an icon-only button, the badge is a child */}
        <Button
          variant='secondary'
          data-icon=''
          ref={buttonRef}
          {...buttonProps}
          onClick={toggle}
          aria-label={panelLabel}
          title={panelLabel}
          className='relative'>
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
        {isOpen && (
          <div
            id={menuId}
            className='vui-card absolute top-full right-0 mt-2 flex w-full flex-col gap-3 p-4 shadow-lg sm:w-80'>
            <MemberListSelects {...selects} />
            {filterName && (
              <Button
                variant='quiet'
                icon={<XIcon className='block size-4' />}
                onClick={() => {
                  // This button goes away with the filter: keep the focus.
                  buttonRef.current?.focus()
                  selects.onFilterOptionChange('all')
                }}>
                {t('clearFilters')}
              </Button>
            )}
          </div>
        )}
      </div>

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
