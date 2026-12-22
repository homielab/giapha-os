'use client'

import { Circle, List, ListTree, Network } from 'lucide-react'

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
      icon: <List className='size-5 sm:size-4' />
    },
    {
      id: 'tree',
      label: t('viewTree'),
      icon: <Network className='size-5 sm:size-4' />
    },
    {
      id: 'mindmap',
      label: t('viewMindmap'),
      icon: <ListTree className='size-5 sm:size-4' />
    },
    {
      id: 'bubble',
      label: t('viewBubble'),
      icon: <Circle className='size-5 sm:size-4' />
    }
  ] as const

  return (
    <div className='mt-4 mb-2 flex justify-center'>
      <div className='vui-join vui-toggle-group'>
        {tabs.map((tab) => {
          const isActive = currentView === tab.id
          return (
            <button
              key={tab.id}
              type='button'
              {...toggleButtonProps(tab.label, isActive)}
              onClick={() => setView(tab.id as ViewMode)}
              className='vui-toggle'>
              <span aria-hidden='true'>{tab.icon}</span>
              <span className='hidden sm:block'>{tab.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
