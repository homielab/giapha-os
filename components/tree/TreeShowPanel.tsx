'use client'

import { Checkbox } from '@homielab/vui-react/checkbox'
import { Input } from '@homielab/vui-react/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@homielab/vui-react/popover'

import type { LazyPopupProps } from '@/components/layout/LazyPopup'
import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'

/** What the tree shows and hides. */
export interface TreeShowProps {
  hideDaughtersInLaw: boolean
  setHideDaughtersInLaw: (val: boolean) => void
  hideSonsInLaw: boolean
  setHideSonsInLaw: (val: boolean) => void
  hideDaughters: boolean
  setHideDaughters: (val: boolean) => void
  hideSons: boolean
  setHideSons: (val: boolean) => void
  hideMales: boolean
  setHideMales: (val: boolean) => void
  hideFemales: boolean
  setHideFemales: (val: boolean) => void
  hideExpandButtons?: boolean
  setHideExpandButtons?: (val: boolean) => void
  autoCollapseLevel?: number
  setAutoCollapseLevel?: (val: number) => void
}

/** The "Show" panel of the tree and the mind map, on the page once its button was pressed. */
export default function TreeShowPanel({
  hideDaughtersInLaw,
  setHideDaughtersInLaw,
  hideSonsInLaw,
  setHideSonsInLaw,
  hideDaughters,
  setHideDaughters,
  hideSons,
  setHideSons,
  hideMales,
  setHideMales,
  hideFemales,
  setHideFemales,
  hideExpandButtons,
  setHideExpandButtons,
  autoCollapseLevel,
  setAutoCollapseLevel,
  trigger,
  defaultOpen
}: TreeShowProps & LazyPopupProps) {
  const { showAvatar, setShowAvatar } = useMemberListView()
  const { t } = useI18n()
  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger render={trigger} />
      <PopoverContent
        align='end'
        aria-label={t('show')}
        className='flex w-56 flex-col gap-3'>
        <div className='text-sm font-medium text-ink-muted'>{t('display')}</div>
        <Checkbox
          label={t('minimal')}
          checked={!showAvatar}
          onChange={(e) => setShowAvatar(!e.target.checked)}
          fieldClassName='text-sm select-none'
        />
        {setHideExpandButtons && (
          <Checkbox
            label={t('hideExpandCollapse')}
            checked={!!hideExpandButtons}
            onChange={(e) => setHideExpandButtons(e.target.checked)}
            fieldClassName='text-sm select-none'
          />
        )}
        {setAutoCollapseLevel && (
          <Input
            label={t('generations')}
            type='number'
            min={0}
            max={99}
            value={autoCollapseLevel ?? 0}
            onChange={(e) => {
              const val = e.target.valueAsNumber
              setAutoCollapseLevel(Number.isFinite(val) ? val : 0)
            }}
            className='w-16 text-center text-sm'
            fieldClassName='flex-row items-center justify-between gap-2 select-none [&>label]:cursor-pointer [&>label]:text-sm [&>label]:font-normal'
          />
        )}

        <div className='h-px w-full bg-line' aria-hidden='true'></div>
        <div className='text-sm font-medium text-ink-muted'>{t('filters')}</div>
        <Checkbox
          label={t('hideDaughtersInLaw')}
          checked={hideDaughtersInLaw}
          onChange={(e) => setHideDaughtersInLaw(e.target.checked)}
          fieldClassName='text-sm select-none'
        />
        <Checkbox
          label={t('hideSonsInLaw')}
          checked={hideSonsInLaw}
          onChange={(e) => setHideSonsInLaw(e.target.checked)}
          fieldClassName='text-sm select-none'
        />
        <Checkbox
          label={t('hideDaughters')}
          checked={hideDaughters}
          onChange={(e) => setHideDaughters(e.target.checked)}
          fieldClassName='text-sm select-none'
        />
        <Checkbox
          label={t('hideSons')}
          checked={hideSons}
          onChange={(e) => setHideSons(e.target.checked)}
          fieldClassName='text-sm select-none'
        />
        <Checkbox
          label={t('hideMales')}
          checked={hideMales}
          onChange={(e) => setHideMales(e.target.checked)}
          fieldClassName='text-sm select-none'
        />
        <Checkbox
          label={t('hideFemales')}
          checked={hideFemales}
          onChange={(e) => setHideFemales(e.target.checked)}
          fieldClassName='text-sm select-none'
        />
      </PopoverContent>
    </Popover>
  )
}
