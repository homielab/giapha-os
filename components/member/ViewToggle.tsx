'use client'

import {
  CircleIcon,
  ListIcon,
  ListTreeIcon,
  NetworkIcon
} from '@homielab/vui-react/icons'
import { Toggle, ToggleGroup } from '@homielab/vui-react/toggle-group'

import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'
import type { ViewMode } from '@/utils/viewMode'

export default function ViewToggle() {
  const { t } = useI18n()
  const { view: currentView, setView } = useMemberListView()

  const tabs = [
    {
      id: 'list',
      label: t('viewList'),
      icon: <ListIcon className='block size-5 sm:size-4' />
    },
    {
      id: 'tree',
      label: t('viewTree'),
      shortLabel: t('viewTreeShort'),
      icon: <NetworkIcon className='block size-5 sm:size-4' />
    },
    {
      id: 'mindmap',
      label: t('viewMindmap'),
      icon: <ListTreeIcon className='block size-5 sm:size-4' />
    },
    {
      id: 'bubble',
      label: t('viewBubble'),
      icon: <CircleIcon className='block size-5 sm:size-4' />
    }
  ] as const

  return (
    // Where four names have no room (a 320 px phone at the largest text) the
    // icons stand alone; each button keeps its full name as its label.
    <div className='@container mt-3 flex justify-center px-4 sm:mt-4 sm:mb-2'>
      <ToggleGroup
        aria-label={t('viewAs')}
        value={[currentView]}
        // Pressing the view already shown sends an empty list: it stays.
        onValueChange={([view]) => view && setView(view as ViewMode)}
        className='max-sm:grid max-sm:w-full max-sm:max-w-sm max-sm:grid-cols-4'>
        {tabs.map((tab) => (
          <Toggle
            key={tab.id}
            value={tab.id}
            aria-label={tab.label}
            className='max-sm:flex-col max-sm:gap-1 max-sm:px-0.5 max-sm:py-1.5 max-sm:text-xs max-sm:leading-tight'>
            <span aria-hidden='true'>{tab.icon}</span>
            <span className='sm:hidden @max-[15rem]:hidden'>
              {'shortLabel' in tab ? tab.shortLabel : tab.label}
            </span>
            <span className='hidden sm:block'>{tab.label}</span>
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  )
}
