'use client'

import { Button } from '@homielab/vui-react/button'
import { XIcon } from '@homielab/vui-react/icons'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@homielab/vui-react/popover'
import { useRef, type RefObject } from 'react'

import type { LazyPopupProps } from '@/components/layout/LazyPopup'
import MemberListSelects, {
  type MemberListSelectsProps
} from '@/components/member/MemberListSelects'
import { useI18n } from '@/lib/i18n/useI18n'

/** Filter and sort of the member list, on the page once their button was pressed. */
export default function MemberListPanel({
  rowRef,
  trigger,
  defaultOpen,
  ...selects
}: MemberListSelectsProps & {
  rowRef: RefObject<HTMLElement | null>
} & LazyPopupProps) {
  const { t } = useI18n()
  const panelButtonRef = useRef<HTMLButtonElement>(null)
  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger ref={panelButtonRef} render={trigger} />
      {/* Hangs from the whole row, so it is as wide as the row on phones */}
      <PopoverContent
        anchor={rowRef}
        align='end'
        aria-label={t('filterAndSort')}
        className='flex w-(--anchor-width) max-w-none flex-col gap-3 sm:w-80 xl:hidden'>
        <MemberListSelects {...selects} />
        {selects.filterOption !== 'all' && (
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
  )
}
