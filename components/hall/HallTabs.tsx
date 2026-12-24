'use client'

import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'

export interface HallTab {
  id: string
  label: string
  content: ReactNode
}

/** The sections of the hall page as tabs; arrow keys move between them. */
export default function HallTabs({
  label,
  tabs
}: {
  label: string
  tabs: HallTab[]
}) {
  const baseId = useId()
  const [active, setActive] = useState(tabs[0]?.id)

  const onKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const move =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!move) return
    event.preventDefault()
    const next = tabs[(index + move + tabs.length) % tabs.length]
    setActive(next.id)
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus()
  }

  return (
    <div className='vui-tabs mt-6'>
      <div className='vui-tablist' role='tablist' aria-label={label}>
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            type='button'
            role='tab'
            id={`${baseId}-tab-${tab.id}`}
            className='vui-tab'
            aria-selected={tab.id === active}
            aria-controls={`${baseId}-panel-${tab.id}`}
            tabIndex={tab.id === active ? 0 : -1}
            onClick={() => setActive(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}>
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role='tabpanel'
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== active}
          className='vui-tabpanel pt-5'>
          {tab.content}
        </div>
      ))}
    </div>
  )
}
