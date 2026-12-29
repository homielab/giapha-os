'use client'

import { Toggle } from '@homielab/vui-react/toggle-group'

import { useI18n } from '@/lib/i18n/useI18n'

export type EventFilter =
  'all' | 'birthday' | 'death_anniversary' | 'custom_event' | 'past'

interface EventFiltersProps {
  filter: EventFilter
  onFilter: (filter: EventFilter) => void
}

/**
 * The kinds of event, on one row that scrolls sideways on a phone instead of
 * wrapping.
 */
export default function EventFilters({ filter, onFilter }: EventFiltersProps) {
  const { t } = useI18n()
  const tabs = [
    { key: 'all', label: t('eventAll') },
    { key: 'death_anniversary', label: t('eventDeaths') },
    { key: 'birthday', label: t('eventBirthdays') },
    { key: 'custom_event', label: t('eventCustom') },
    { key: 'past', label: t('eventPast') }
  ] as const

  return (
    <div
      role='group'
      aria-label={t('eventFilters')}
      className='-mx-4 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden'>
      {tabs.map((tab) => (
        <Toggle
          key={tab.key}
          pressed={filter === tab.key}
          onPressedChange={() => onFilter(tab.key)}
          className='shrink-0 whitespace-nowrap'>
          {tab.label}
        </Toggle>
      ))}
    </div>
  )
}
