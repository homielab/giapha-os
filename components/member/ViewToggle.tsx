'use client'

import {
  CircleIcon,
  ListIcon,
  ListTreeIcon,
  NetworkIcon
} from '@homielab/vui-react/icons'

import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'
import { toggleButtonProps } from '@/utils/a11y'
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
      <div className='vui-join vui-toggle-group max-sm:grid max-sm:w-full max-sm:max-w-sm max-sm:grid-cols-4'>
        {tabs.map((tab) => {
          const isActive = currentView === tab.id
          return (
            <button
              key={tab.id}
              type='button'
              {...toggleButtonProps(tab.label, isActive)}
              onClick={() => setView(tab.id as ViewMode)}
              className='vui-toggle max-sm:flex-col max-sm:gap-1 max-sm:px-0.5 max-sm:py-1.5 max-sm:text-xs max-sm:leading-tight'>
              <span aria-hidden='true'>{tab.icon}</span>
              <span className='sm:hidden @max-[15rem]:hidden'>
                {'shortLabel' in tab ? tab.shortLabel : tab.label}
              </span>
              <span className='hidden sm:block'>{tab.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
